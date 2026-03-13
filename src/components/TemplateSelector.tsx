import React, { useState, useEffect } from 'react';
import { X, FileText, Check, ChevronRight } from 'lucide-react';
import { PlanTemplate, getTemplatesByCategoryAndType, getTemplatesByType } from '../data/templates';

interface TemplateSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  planType: 'workout' | 'meal' | 'supplement';
  onSelectTemplate: (template: PlanTemplate) => void;
}

const TemplateSelector: React.FC<TemplateSelectorProps> = ({
  isOpen,
  onClose,
  planType,
  onSelectTemplate
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'calorie-surplus' | 'calorie-deficit' | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<PlanTemplate | null>(null);

  // For workout and supplement plans, skip category selection
  const skipCategorySelection = planType === 'workout' || planType === 'supplement';

  // Reset state when modal opens/closes or plan type changes
  useEffect(() => {
    if (isOpen) {
      setSelectedCategory(skipCategorySelection ? 'calorie-surplus' : null); // Default for non-meal plans
      setSelectedTemplate(null);
    }
  }, [isOpen, planType, skipCategorySelection]);

  if (!isOpen) return null;

  const handleCategorySelect = (category: 'calorie-surplus' | 'calorie-deficit') => {
    setSelectedCategory(category);
    setSelectedTemplate(null);
  };

  const handleTemplateSelect = (template: PlanTemplate) => {
    setSelectedTemplate(template);
  };

  const handleConfirmSelection = () => {
    if (selectedTemplate) {
      onSelectTemplate(selectedTemplate);
      onClose();
    }
  };

  const handleBack = () => {
    if (selectedTemplate) {
      setSelectedTemplate(null);
    } else if (selectedCategory && !skipCategorySelection) {
      setSelectedCategory(null);
    }
  };

  // Get templates based on plan type
  const templates = skipCategorySelection
    ? getTemplatesByType(planType)
    : (selectedCategory ? getTemplatesByCategoryAndType(selectedCategory, planType) : []);

  const getCategoryColor = (category: 'calorie-surplus' | 'calorie-deficit') => {
    return category === 'calorie-surplus'
      ? 'from-green-500 to-green-600'
      : 'from-orange-500 to-orange-600';
  };

  const getPlanTypeIcon = () => {
    switch (planType) {
      case 'workout': return '🏋️';
      case 'meal': return '🍽️';
      case 'supplement': return '💊';
      default: return '📋';
    }
  };

  const shouldShowCategorySelection = !skipCategorySelection && !selectedCategory;
  const shouldShowTemplateSelection = (skipCategorySelection || selectedCategory) && !selectedTemplate;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-2 sm:p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[85vh] sm:max-h-[90vh] overflow-hidden transform transition-all flex flex-col">
        {/* Header */}
        <div className="px-3 sm:px-6 py-3 sm:py-4 border-b border-gray-200 flex justify-between items-center flex-shrink-0">
          <div className="flex items-center min-w-0">
            <div className="bg-gradient-to-r from-blue-500 to-blue-600 w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center mr-2 sm:mr-3 flex-shrink-0">
              <FileText className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-xl font-bold text-gray-900 truncate">
                Select {planType.charAt(0).toUpperCase() + planType.slice(1)} Template
              </h2>
              <p className="text-xs sm:text-sm text-gray-500 hidden sm:block">Choose a pre-built template to customize</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-full hover:bg-gray-100 flex-shrink-0 ml-2"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-3 sm:p-6 overflow-y-auto flex-1 min-h-0">
          {shouldShowCategorySelection ? (
            /* Category Selection - Only for meal plans */
            <div className="space-y-3 sm:space-y-4">
              <div className="text-center mb-3 sm:mb-6">
                <div className="text-3xl sm:text-4xl mb-2">{getPlanTypeIcon()}</div>
                <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-1 sm:mb-2">
                  Choose Your Goal
                </h3>
                <p className="text-sm sm:text-base text-gray-600">
                  Select the category that matches your fitness goal
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <button
                  onClick={() => handleCategorySelect('calorie-surplus')}
                  className="p-4 sm:p-6 border-2 border-gray-200 rounded-xl hover:border-green-300 hover:bg-green-50 transition-all group"
                >
                  <div className="flex items-center justify-between mb-2 sm:mb-4">
                    <div className={`bg-gradient-to-r ${getCategoryColor('calorie-surplus')} w-10 h-10 sm:w-12 sm:h-12 rounded-lg flex items-center justify-center`}>
                      <span className="text-white text-lg sm:text-xl font-bold">💪</span>
                    </div>
                    <ChevronRight className="h-5 w-5 text-gray-400 group-hover:text-green-500" />
                  </div>
                  <h4 className="text-base sm:text-lg font-bold text-gray-900 mb-1 sm:mb-2">Calorie Surplus</h4>
                  <p className="text-gray-600 text-xs sm:text-sm">
                    Build muscle mass, gain weight, and increase strength
                  </p>
                </button>

                <button
                  onClick={() => handleCategorySelect('calorie-deficit')}
                  className="p-4 sm:p-6 border-2 border-gray-200 rounded-xl hover:border-orange-300 hover:bg-orange-50 transition-all group"
                >
                  <div className="flex items-center justify-between mb-2 sm:mb-4">
                    <div className={`bg-gradient-to-r ${getCategoryColor('calorie-deficit')} w-10 h-10 sm:w-12 sm:h-12 rounded-lg flex items-center justify-center`}>
                      <span className="text-white text-lg sm:text-xl font-bold">🔥</span>
                    </div>
                    <ChevronRight className="h-5 w-5 text-gray-400 group-hover:text-orange-500" />
                  </div>
                  <h4 className="text-base sm:text-lg font-bold text-gray-900 mb-1 sm:mb-2">Calorie Deficit</h4>
                  <p className="text-gray-600 text-xs sm:text-sm">
                    Lose weight, burn fat, and improve definition
                  </p>
                </button>
              </div>
            </div>
          ) : shouldShowTemplateSelection ? (
            /* Template Selection */
            <div className="space-y-3 sm:space-y-4">
              <div className="flex items-center mb-3 sm:mb-6">
                {!skipCategorySelection && (
                  <button
                    onClick={handleBack}
                    className="mr-3 p-1 rounded-full hover:bg-gray-100"
                  >
                    <ChevronRight className="h-5 w-5 text-gray-500 rotate-180" />
                  </button>
                )}
                <div>
                  <h3 className="text-lg font-medium text-gray-900">
                    {skipCategorySelection
                      ? `${planType.charAt(0).toUpperCase() + planType.slice(1)} Templates`
                      : `${selectedCategory === 'calorie-surplus' ? 'Calorie Surplus' : 'Calorie Deficit'} Templates`
                    }
                  </h3>
                  <p className="text-sm text-gray-600">
                    Choose a {planType} template to start with
                  </p>
                </div>
              </div>

              {templates.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <p>No templates available for this {skipCategorySelection ? 'plan type' : 'category and plan type'}.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {templates.map((template) => (
                    <button
                      key={template.id}
                      onClick={() => handleTemplateSelect(template)}
                      className="w-full p-4 border-2 border-gray-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 transition-all text-left"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <h4 className="font-medium text-gray-900 mb-1">
                            {template.name}
                          </h4>
                          <p className="text-sm text-gray-600">
                            {template.description}
                          </p>
                        </div>
                        <ChevronRight className="h-5 w-5 text-gray-400 ml-2" />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* Template Preview */
            <div className="space-y-4">
              <div className="flex items-center mb-6">
                <button
                  onClick={handleBack}
                  className="mr-3 p-1 rounded-full hover:bg-gray-100"
                >
                  <ChevronRight className="h-5 w-5 text-gray-500 rotate-180" />
                </button>
                <div>
                  <h3 className="text-lg font-medium text-gray-900">
                    Template Preview
                  </h3>
                  <p className="text-sm text-gray-600">
                    Review and confirm your selection
                  </p>
                </div>
              </div>

              <div className="bg-gray-50 rounded-lg p-4 mb-4">
                <h4 className="font-bold text-gray-900 mb-2">{selectedTemplate?.name}</h4>
                <p className="text-sm text-gray-600 mb-3">{selectedTemplate?.description}</p>
                {!skipCategorySelection && selectedTemplate && (
                  <div className="text-xs text-gray-500">
                    Category: {selectedTemplate.category === 'calorie-surplus' ? 'Calorie Surplus' : 'Calorie Deficit'}
                  </div>
                )}
              </div>

              <div className="bg-white border border-gray-200 rounded-lg">
                <div className="p-2 sm:p-3 border-b border-gray-200">
                  <h5 className="font-medium text-gray-900 text-sm sm:text-base">Template Content Preview</h5>
                </div>
                <div className="p-3 sm:p-4 max-h-32 sm:max-h-48 overflow-y-auto">
                  <pre className="text-sm text-gray-700 whitespace-pre-wrap font-sans">
                    {selectedTemplate?.content.substring(0, 500)}
                    {selectedTemplate && selectedTemplate.content.length > 500 && '...'}
                  </pre>
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 sm:p-4">
                <div className="flex items-start">
                  <div className="mr-2">💡</div>
                  <div>
                    <p className="text-xs sm:text-sm text-blue-800 font-medium mb-1">
                      This template will replace the current plan content
                    </p>
                    <p className="text-xs text-blue-600">
                      You can customize and edit the template after applying it
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-3 sm:px-6 py-3 sm:py-4 border-t border-gray-200 flex justify-between flex-shrink-0 bg-white">
          <button
            onClick={selectedTemplate ? handleBack : onClose}
            className="px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
          >
            {selectedTemplate ? 'Back' : 'Cancel'}
          </button>

          {selectedTemplate && (
            <button
              onClick={handleConfirmSelection}
              className="flex items-center px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white bg-gradient-to-r from-blue-500 to-blue-600 rounded-md hover:opacity-90 transition-colors"
            >
              <Check className="h-4 w-4 mr-1 sm:mr-2" />
              Apply Template
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default TemplateSelector; 