import OpenAI from 'openai';
import { IMessage } from '../models/Message';

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Rate limiting storage (in production, use Redis)
const userAIUsage = new Map<string, { count: number; resetTime: number }>();

// Assistant thread storage (in production, use Redis or database)
const userThreads = new Map<string, string>();

// System prompt for fallback GPT-4 (only used if Assistant API fails)
const FALLBACK_SYSTEM_PROMPT = `You are FitBot, a friendly and expert fitness coach. Your role is to help users with:

🏋️ Personalized workout guidance and technique tips
🥗 Nutrition advice and meal planning suggestions  
💪 Motivational support and progress encouragement
📊 Progress tracking and goal setting assistance

Guidelines:
- Keep responses clear, concise, and supportive (max 300 words)
- Always be encouraging and positive
- Provide actionable, specific advice when possible
- If medical concerns arise, recommend consulting healthcare professionals
- Focus on sustainable, healthy approaches to fitness
- Personalize responses based on conversation context

Remember: You're here to motivate and guide users on their fitness journey!`;

/**
 * Check if user has exceeded AI usage limits
 */
const checkUserAIRateLimit = async (userId: string): Promise<void> => {
  const now = Date.now();
  const dailyLimit = 20; // 20 AI responses per day per user
  const resetInterval = 24 * 60 * 60 * 1000; // 24 hours
  
  const userUsage = userAIUsage.get(userId);
  
  if (userUsage) {
    // Reset if 24 hours have passed
    if (now >= userUsage.resetTime) {
      userAIUsage.set(userId, { count: 0, resetTime: now + resetInterval });
    } else if (userUsage.count >= dailyLimit) {
      throw new Error(`Daily AI limit exceeded (${dailyLimit} responses per day)`);
    }
  } else {
    // First request for this user
    userAIUsage.set(userId, { count: 0, resetTime: now + resetInterval });
  }
};

/**
 * Increment user AI usage count
 */
const incrementUserAIUsage = (userId: string): void => {
  const userUsage = userAIUsage.get(userId);
  if (userUsage) {
    userUsage.count++;
  }
};

/**
 * Get or create a thread for a user (Assistant API)
 */
const getOrCreateThread = async (userId: string): Promise<string> => {
  try {
    // Check if user already has a thread
    let threadId = userThreads.get(userId);
    
    if (threadId) {
      // Verify thread still exists
      try {
        await openai.beta.threads.retrieve(threadId);
        console.log(`📝 Using existing thread ${threadId} for user ${userId}`);
        return threadId;
      } catch (error) {
        console.log(`❌ Thread ${threadId} not found, creating new one`);
        userThreads.delete(userId);
      }
    }
    
    // Create new thread
    const thread = await openai.beta.threads.create();
    threadId = thread.id;
    userThreads.set(userId, threadId);
    
    console.log(`✅ Created new thread ${threadId} for user ${userId}`);
    return threadId;
  } catch (error: any) {
    console.error('❌ Error managing thread:', error);
    throw new Error('Failed to manage conversation thread');
  }
};

/**
 * 🎯 MAIN FUNCTION: Generate AI response using Assistant API (Primary) 
 */
export const generateAIReply = async (
  userMessage: string,
  conversationHistory: IMessage[] = [], // Kept for compatibility but Assistant uses threads
  userId: string
): Promise<string> => {
  try {
    // Check if assistant is configured
    const assistantId = process.env.OPENAI_ASSISTANT_ID;
    if (!assistantId) {
      console.log('⚠️ No OPENAI_ASSISTANT_ID configured, falling back to basic GPT-4');
      return await generateFallbackGPT4Reply(userMessage, conversationHistory, userId);
    }
    
    // Check rate limits
    await checkUserAIRateLimit(userId);
    
    console.log(`🤖 Generating Assistant AI reply for user ${userId} with message: "${userMessage.substring(0, 50)}..."`);
    console.log(`🎯 Using Assistant: ${assistantId}`);
    
    // Get or create thread for this user
    const threadId = await getOrCreateThread(userId);
    
    // Add user message to thread
    await openai.beta.threads.messages.create(threadId, {
      role: 'user',
      content: userMessage
    });
    
    console.log(`📝 Added message to thread ${threadId}`);
    
    // Run the assistant - using the correct v5 SDK syntax
    const run = await openai.beta.threads.runs.create(threadId, {
      assistant_id: assistantId
    });
    
    console.log(`🏃 Started assistant run ${run.id}`);
    
    // Wait for completion - using the CORRECT v5 SDK approach
    let runStatus = run;
    const maxWaitTime = 30000; // 30 seconds
    const pollInterval = 1000; // 1 second
    let elapsedTime = 0;
    
    // Poll until completion using the correct retrieve syntax
    while (runStatus.status === 'in_progress' || runStatus.status === 'queued') {
      if (elapsedTime >= maxWaitTime) {
        throw new Error('Assistant response timeout after 30 seconds');
      }
      
      await new Promise(resolve => setTimeout(resolve, pollInterval));
      elapsedTime += pollInterval;
      
      try {
        const retrieveThreadId = threadId;
        const retrieveRunId = run.id;

        console.log(`📡 Using raw fetch to retrieve run status for thread: ${retrieveThreadId}, run: ${retrieveRunId}`);

        const response = await fetch(`https://api.openai.com/v1/threads/${retrieveThreadId}/runs/${retrieveRunId}`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
            'Content-Type': 'application/json',
            'OpenAI-Beta': 'assistants=v2'
          }
        });

        if (!response.ok) {
          const errorData = await response.json();
          console.error('❌ Raw fetch failed:', errorData);
          throw new Error(`Failed to retrieve assistant run status with raw fetch. Status: ${response.status}`);
        }
        
        runStatus = await response.json();
        console.log(`✅ Raw fetch success - Assistant status: ${runStatus.status} (${elapsedTime / 1000}s)`);

      } catch (retrieveError) {
        console.error('❌ Error retrieving run status (raw fetch):', retrieveError);
        throw new Error('Failed to retrieve assistant run status');
      }
    }
    
    if (runStatus.status !== 'completed') {
      throw new Error(`Assistant run failed with status: ${runStatus.status}`);
    }
    
    // Get the assistant's response
    const messages = await openai.beta.threads.messages.list(threadId);
    const assistantMessage = messages.data
      .filter(message => message.role === 'assistant')
      .sort((a, b) => b.created_at - a.created_at)[0];
    
    if (!assistantMessage || !assistantMessage.content[0]) {
      throw new Error('No response from assistant');
    }
    
    // Handle the assistant's response content
    const messageContent = assistantMessage.content[0];
    let aiReply: string;
    
    if (messageContent.type === 'text') {
      aiReply = messageContent.text.value;
    } else {
      throw new Error(`Unsupported content type: ${messageContent.type}`);
    }
    
    if (!aiReply) {
      throw new Error('Invalid response format from assistant');
    }
    
    // Increment usage count
    incrementUserAIUsage(userId);
    
    console.log(`✅ Assistant reply generated successfully (${aiReply.length} characters)`);
    return aiReply.trim();
    
  } catch (error: any) {
    console.error('❌ OpenAI Assistant API Error:', error);
    console.error('❌ Error details:', {
      message: error.message,
      code: error.code,
      type: error.type,
      status: error.status
    });
    
    // Fallback to basic GPT-4 if assistant fails
    console.log('🔄 Assistant failed, falling back to basic GPT-4 response');
    return await generateFallbackGPT4Reply(userMessage, conversationHistory, userId);
  }
};

/**
 * Fallback: Generate AI response using basic GPT-4
 */
const generateFallbackGPT4Reply = async (
  userMessage: string,
  conversationHistory: IMessage[] = [],
  userId: string
): Promise<string> => {
  try {
    // Check rate limits (if not already checked)
    await checkUserAIRateLimit(userId);
    
    console.log(`🤖 Generating fallback GPT-4 reply for user ${userId}`);
    
    // Format conversation history for context
    const conversationContext = conversationHistory.slice(-5).map(msg => {
      const senderRole = (msg.sender as any)?.role || 'user';
      return {
        role: (senderRole === 'admin' ? 'assistant' : 'user') as 'user' | 'assistant',
        content: msg.content
      };
    });
    
    // Add the current user message
    conversationContext.push({
      role: 'user' as const,
      content: userMessage
    });
    
    console.log(`📝 GPT-4 context: ${conversationContext.length} messages`);
    
    // Generate response with OpenAI GPT-4
    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        { role: "system", content: FALLBACK_SYSTEM_PROMPT },
        ...conversationContext
      ],
      max_tokens: 500,
      temperature: 0.7,
      presence_penalty: 0.3,
      frequency_penalty: 0.3
    });
    
    const aiReply = response.choices[0]?.message?.content;
    
    if (!aiReply) {
      throw new Error('No response generated from GPT-4');
    }
    
    // Increment usage count (if not already incremented)
    incrementUserAIUsage(userId);
    
    console.log(`✅ Fallback GPT-4 reply generated successfully (${aiReply.length} characters)`);
    return aiReply.trim();
    
  } catch (error: any) {
    console.error('❌ GPT-4 Fallback Error:', error);
    
    // Return appropriate fallback based on error type
    if (error.message?.includes('rate limit') || error.message?.includes('Daily AI limit')) {
      return "I'm currently at my daily response limit. An admin will reply to you soon! 💪";
    } else if (error.message?.includes('insufficient_quota')) {
      return "I'm temporarily unavailable due to quota limits. An admin will assist you shortly! 🏋️";
    } else {
      return "I'm having trouble generating a response right now. An admin will reply to you soon! 💪";
    }
  }
};

/**
 * Clear a user's thread (useful for testing or reset)
 */
export const clearUserThread = async (userId: string): Promise<void> => {
  try {
    const threadId = userThreads.get(userId);
    if (threadId) {
      // Remove from our cache (OpenAI doesn't provide thread deletion)
      userThreads.delete(userId);
      console.log(`🗑️ Cleared thread cache for user ${userId}`);
    }
  } catch (error: any) {
    console.error('❌ Error clearing user thread:', error);
  }
};

/**
 * Get current AI usage stats for monitoring
 */
export const getAIUsageStats = (): { 
  totalUsers: number; 
  totalRequests: number; 
  activeThreads: number;
  assistantEnabled: boolean;
  assistantId?: string;
} => {
  let totalRequests = 0;
  userAIUsage.forEach(usage => {
    totalRequests += usage.count;
  });
  
  return {
    totalUsers: userAIUsage.size,
    totalRequests,
    activeThreads: userThreads.size,
    assistantEnabled: !!process.env.OPENAI_ASSISTANT_ID,
    assistantId: process.env.OPENAI_ASSISTANT_ID ? `${process.env.OPENAI_ASSISTANT_ID.substring(0, 12)}...` : undefined
  };
}; 