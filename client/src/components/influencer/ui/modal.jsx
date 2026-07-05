import React, { useEffect } from 'react';
import { X } from 'lucide-react';


function Modal({ isOpen, onClose, title, children, size = 'md', backgroundImage }){
    useEffect(() => {
        const handleEsc = (e) => {
            if(e.key === 'Escape') onClose(); 
        };
        if(isOpen){
            document.addEventListener('keydown', handleEsc);
            document.body.style.overflow = 'hidden'; 
        }
        return() => {
            document.removeEventListener('keydown', handleEsc);
            document.body.style.overflow = 'auto';
        };
    }, [isOpen, onClose]);
    
    if(!isOpen) return null;

    const sizeClasses = {
        sm: 'max-w-md',
        md: 'max-w-lg',
        lg: 'max-w-xl',
        xl: 'max-w-4xl',
        full: 'max-w-full'
    };

    return(
        <div 
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ backgroundColor: 'rgba(0, 0, 0, 0.8)' }}
        >  
            <div 
                className="absolute inset-0" 
                onClick={onClose}
                aria-hidden="true"
            />
            
            <div 
                className={`relative bg-white rounded-2xl shadow-2xl w-full ${sizeClasses[size]} mx-auto overflow-hidden`}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Close button */}
                {!title && (
                    <button
                        type="button"
                        onClick={onClose}
                        className="absolute top-4 right-4 z-20 text-gray-400 hover:text-gray-600 focus:outline-none rounded-full p-1.5 hover:bg-white/50 bg-white/30 backdrop-blur-sm transition-all"
                        aria-label="Close modal"
                    >
                        <X size={20} />
                    </button>
                )}
                
                {/* Header */}
                {title && (
                    <div className="relative flex items-center justify-between p-4 border-b border-gray-200 bg-white/80 backdrop-blur-sm z-10">
                        <h3 className="text-lg font-semibold">{title}</h3>
                        <button
                            type="button"
                            onClick={onClose}
                            className="text-gray-400 hover:text-gray-500 focus:outline-none rounded-full p-1 hover:bg-gray-100"
                            aria-label="Close modal"
                        >
                            <X size={20} />
                        </button>
                    </div>
                )}
                
                {/* Body with scrollable background */}
                <div className="relative max-h-[80vh] overflow-y-auto z-10">
                    {/* Background image - scrolls with content */}
                    {backgroundImage && (
                        <div 
                            className="absolute top-0 left-0 right-0 pointer-events-none"
                            style={{
                                height: '300px',
                                backgroundImage: `url(${backgroundImage})`,
                                backgroundSize: 'contain',
                                backgroundPosition: 'center top',
                                backgroundRepeat: 'no-repeat',
                                zIndex: 0,
                            }}
                        />
                    )}
                    
                    {/* Content */}
                    <div className="relative z-10">
                        {children}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Modal;