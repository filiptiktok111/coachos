import React from 'react';
import { Heart } from 'lucide-react';

interface FooterProps {
  className?: string;
}

const Footer: React.FC<FooterProps> = ({ className = '' }) => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className={`bg-gradient-to-r from-blue-700 to-indigo-800 text-white py-4 mt-auto ${className}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center text-center">
          {/* Logo Image */}
          <div className="mb-3">
            <img
              src="/icons/logo.png"
              alt="Coach OS Logo"
              className="h-12 w-auto mx-auto"
              loading="lazy"
              decoding="async"
              width="48"
              height="48"
              style={{ aspectRatio: '1/1' }}
            />
            <p className="text-white text-xs mt-1">
              Hard work, No stone unturned, No excuses, No regrets.
            </p>
          </div>
        </div>

        <div className="mt-3 border-t border-indigo-600 pt-3 flex flex-col items-center text-center">
          <p className="text-gray-300 text-xs mb-1">
            &copy; {currentYear} Coach OS. All rights reserved.
          </p>
          <p className="text-gray-300 text-xs flex items-center">
            Made with <Heart className="h-3 w-3 text-red-500 mx-1" /> by F.T-N.B
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer; 