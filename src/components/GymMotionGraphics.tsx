import React from 'react';
import { Dumbbell, Activity, Zap, Target } from 'lucide-react';

const GymMotionGraphics: React.FC = () => {
  const imageUrl = '/icons/logo.png';

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {/* Moving Images with different animations - Total 12 instances */}

      {/* Image 1 - Moving across horizontally */}
      <div
        className="absolute top-1/4 -left-32 opacity-50 animate-move-across"
        style={{ willChange: 'transform' }}
      >
        <img
          src={imageUrl}
          alt="Fitness background"
          className="h-20 w-20 object-cover rounded-lg transform rotate-12"
          loading="lazy"
          decoding="async"
        />
      </div>

      {/* Image 2 - Moving diagonally */}
      <div
        className="absolute -bottom-24 -left-24 opacity-60 animate-move-diagonal"
        style={{ willChange: 'transform' }}
      >
        <img
          src={imageUrl}
          alt="Fitness background"
          className="h-14 w-14 object-cover rounded-full transform -rotate-45"
          loading="lazy"
          decoding="async"
        />
      </div>

      {/* Image 3 - Moving vertically */}
      <div
        className="absolute -top-28 right-1/4 opacity-55 animate-move-vertical"
        style={{ willChange: 'transform' }}
      >
        <img
          src={imageUrl}
          alt="Fitness background"
          className="h-14 w-14 object-cover rounded-xl transform rotate-90"
          loading="lazy"
          decoding="async"
        />
      </div>

      {/* Image 4 - Slow horizontal movement with delay */}
      <div
        className="absolute top-2/3 -left-20 opacity-50 animate-move-across"
        style={{ animationDelay: '8s', willChange: 'transform' }}
      >
        <img
          src={imageUrl}
          alt="Fitness background"
          className="h-16 w-16 object-cover rounded-lg transform -rotate-12"
          loading="lazy"
          decoding="async"
        />
      </div>

      {/* Image 5 - Diagonal movement with delay */}
      <div
        className="absolute -top-36 -right-36 opacity-60 animate-move-diagonal"
        style={{ animationDelay: '4s', willChange: 'transform' }}
      >
        <img
          src={imageUrl}
          alt="Fitness background"
          className="h-14 w-14 object-cover rounded-2xl transform rotate-45"
          loading="lazy"
          decoding="async"
        />
      </div>

      {/* Image 7 - Vertical movement center */}
      <div
        className="absolute -top-22 left-1/2 opacity-50 animate-move-vertical"
        style={{ animationDelay: '6s', willChange: 'transform' }}
      >
        <img
          src={imageUrl}
          alt="Fitness background"
          className="h-14 w-14 object-cover rounded-lg transform -rotate-60"
          loading="lazy"
          decoding="async"
        />
      </div>

      {/* Image 8 - Diagonal from top right */}
      <div
        className="absolute -top-28 -right-28 opacity-60 animate-move-diagonal"
        style={{ animationDelay: '10s', willChange: 'transform' }}
      >
        <img
          src={imageUrl}
          alt="Fitness background"
          className="h-14 w-14 object-cover rounded-xl transform rotate-30"
          loading="lazy"
          decoding="async"
        />
      </div>

      {/* Image 9 - Horizontal slow movement top */}
      <div
        className="absolute top-12 -left-18 opacity-55 animate-move-across"
        style={{ animationDelay: '12s', willChange: 'transform' }}
      >
        <img
          src={imageUrl}
          alt="Fitness background"
          className="h-14 w-14 object-cover rounded-2xl transform -rotate-90"
          loading="lazy"
          decoding="async"
        />
      </div>

      {/* Image 10 - Vertical movement left side */}
      <div
        className="absolute -top-24 left-1/4 opacity-50 animate-move-vertical"
        style={{ animationDelay: '3s', willChange: 'transform' }}
      >
        <img
          src={imageUrl}
          alt="Fitness background"
          className="h-14 w-14 object-cover rounded-full transform rotate-15"
          loading="lazy"
          decoding="async"
        />
      </div>

      {/* Image 12 - Horizontal movement bottom */}
      <div
        className="absolute bottom-12 -left-22 opacity-52 animate-move-across"
        style={{ animationDelay: '9s', willChange: 'transform' }}
      >
        <img
          src={imageUrl}
          alt="Fitness background"
          className="h-16 w-16 object-cover rounded-xl transform rotate-120"
          loading="lazy"
          decoding="async"
        />
      </div>

      {/* Image 13 - Vertical movement right side */}
      <div
        className="absolute -top-26 right-1/3 opacity-55 animate-move-vertical"
        style={{ animationDelay: '1s', willChange: 'transform' }}
      >
        <img
          src={imageUrl}
          alt="Fitness background"
          className="h-14 w-14 object-cover rounded-2xl transform -rotate-45"
          loading="lazy"
          decoding="async"
        />
      </div>

      {/* Image 15 - Horizontal movement high */}
      <div
        className="absolute top-6 -left-20 opacity-50 animate-move-across"
        style={{ animationDelay: '5s', willChange: 'transform' }}
      >
        <img
          src={imageUrl}
          alt="Fitness background"
          className="h-16 w-16 object-cover rounded-lg transform -rotate-15"
          loading="lazy"
          decoding="async"
        />
      </div>

      {/* Floating dumbbells and gym accessories */}

      {/* Large dumbbell - top left */}
      <div
        className="absolute top-10 left-10 opacity-10 animate-float-slow"
        style={{ willChange: 'transform' }}
      >
        <Dumbbell className="h-32 w-32 text-white transform rotate-12" />
      </div>

      {/* Medium dumbbell - top right */}
      <div
        className="absolute top-20 right-16 opacity-15 animate-float-medium"
        style={{ willChange: 'transform' }}
      >
        <Dumbbell className="h-24 w-24 text-white transform -rotate-45" />
      </div>

      {/* Small dumbbell - bottom left */}
      <div
        className="absolute bottom-16 left-20 opacity-20 animate-float-fast"
        style={{ willChange: 'transform' }}
      >
        <Dumbbell className="h-16 w-16 text-white transform rotate-90" />
      </div>

      {/* Activity icon - middle left */}
      <div
        className="absolute top-1/2 left-8 opacity-10 animate-pulse-slow"
        style={{ willChange: 'opacity' }}
      >
        <Activity className="h-20 w-20 text-white transform -rotate-12" />
      </div>

      {/* Zap icon - middle right */}
      <div
        className="absolute top-1/3 right-12 opacity-15 animate-bounce-slow"
        style={{ willChange: 'transform' }}
      >
        <Zap className="h-18 w-18 text-white transform rotate-45" />
      </div>

      {/* Target icon - bottom right */}
      <div
        className="absolute bottom-20 right-8 opacity-12 animate-float-medium"
        style={{ willChange: 'transform' }}
      >
        <Target className="h-22 w-22 text-white transform -rotate-30" />
      </div>

      {/* Additional small elements for richness */}
      <div
        className="absolute top-1/4 left-1/4 opacity-8 animate-float-slow"
        style={{ willChange: 'transform' }}
      >
        <div className="w-8 h-8 bg-white rounded-full animate-ping"></div>
      </div>

      <div
        className="absolute bottom-1/3 right-1/4 opacity-10 animate-float-fast"
        style={{ willChange: 'transform' }}
      >
        <div className="w-6 h-6 bg-white rounded-full animate-pulse"></div>
      </div>

      <div
        className="absolute top-3/4 left-1/3 opacity-12 animate-bounce-slow"
        style={{ willChange: 'transform' }}
      >
        <div className="w-4 h-4 bg-white rounded-full"></div>
      </div>

      {/* Gradient overlay circles for depth */}
      <div
        className="absolute top-0 left-0 w-96 h-96 bg-gradient-to-br from-blue-400/5 to-transparent rounded-full animate-float-slow"
        style={{ willChange: 'transform' }}
      ></div>
      <div
        className="absolute bottom-0 right-0 w-80 h-80 bg-gradient-to-tl from-indigo-400/5 to-transparent rounded-full animate-float-medium"
        style={{ willChange: 'transform' }}
      ></div>
      <div
        className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-gradient-to-r from-purple-400/5 to-transparent rounded-full animate-pulse-slow"
        style={{ willChange: 'transform' }}
      ></div>
    </div>
  );
};

export default GymMotionGraphics; 