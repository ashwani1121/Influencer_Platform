const multer = require('multer');
const fs = require('fs');
const path = require('path');

// Create upload directory if it doesn't exist
const createUploadDir = (subDir) => {
    const uploadDir = path.join(process.cwd(), 'uploads', subDir);
    if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
    }
    return uploadDir;
};

// Factory function to create multer storage for a specific subdirectory
const createStorage = (subDir) => {
    return multer.diskStorage({
        destination: (req, file, cb) => {
            const uploadDir = createUploadDir(subDir);
            cb(null, uploadDir);
        },
        filename: (req, file, cb) => {
            const sanitizedName = file.originalname.replace(/\s+/g, '-').replace(/[^a-zA-Z0-9.-]/g, '');
            cb(null, `${Date.now()}-${sanitizedName}`);
        },
    });
};

// File filter function for socialmedia uploads
const socialmediaFileFilter = (req, file, cb) => {
    const allowedTypes = {
        icon: ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'],
        platform_icon: ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'],
        guide_image: ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp']
    };
    if (allowedTypes[file.fieldname]?.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(
            new Error(`Invalid file type for ${file.fieldname}. Allowed types: ${allowedTypes[file.fieldname]?.join(', ') || 'none'}`),
            false
        );
    }
};

// File filter function for campaign uploads
const campaignFileFilter = (req, file, cb) => {
    const allowedTypes = {
        pdf_files: ['application/pdf'],
        video_files: [
            'video/mp4',
            'video/mpeg',
            'video/quicktime',
            'video/x-msvideo',
            'video/x-ms-wmv',
            'video/webm'
        ],
        image_files: [
            'image/jpeg',
            'image/jpg',
            'image/png',
            'image/gif',
            'image/webp'
        ]
    };
    if (allowedTypes[file.fieldname]?.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(
            new Error(`Invalid file type for ${file.fieldname}. Allowed types: ${allowedTypes[file.fieldname]?.join(', ') || 'none'}`),
            false
        );
    }
};

// Create multer upload instances
const uploadMiddleware = {

    // Social media uploads 
    socialmedia: multer({
        storage: createStorage('socialmedia'),
        fileFilter: socialmediaFileFilter,
        limits: {
            fileSize: 5 * 1024 * 1024, // 5MB limit
        }
    }),

    // Campaign file uploads 
    campaigns: multer({
        storage: createStorage('campaigns'),
        fileFilter: campaignFileFilter,
        limits: {
            fileSize: 50 * 1024 * 1024, // 50MB limit per file
            files: 20 // Max 20 files total
        }
    }),

    // Profile Image 
    profile: multer({
        storage: createStorage('profile'),
        limits: { fileSize: 5 * 1024 * 1024 },
        fileFilter: (req, file, cb) => {
            const allowed = [
                "image/jpeg",
                "image/jpg",
                "image/png",
                "image/webp"
            ];

            if (allowed.includes(file.mimetype)) {
                cb(null, true);
            } else {
                cb(new Error("Only image files allowed"), false);
            }
        }
    }),

    // Banner images upload
    bannerImages: multer({
        storage: createStorage('banner'),
        limits: {
            fileSize: 50 * 1024 * 1024,
            files: 20
        },
        fileFilter: (req, file, cb) => {
            cb(null, true); // accept everything
        }
    })
};

// Error handling middleware for Multer errors
const handleMulterError = (err, req, res, next) => {
    console.error('Multer error:', err);
    if (err instanceof multer.MulterError) {
        let message = 'File upload error';
        // Provide more specific error messages
        switch (err.code) {
            case 'LIMIT_FILE_SIZE':
                message = 'File size too large. Maximum 50MB per file allowed.';
                break;
            case 'LIMIT_FILE_COUNT':
                message = 'Too many files uploaded.';
                break;
            case 'LIMIT_FIELD_COUNT':
                message = 'Too many fields in the form.';
                break;
            case 'LIMIT_UNEXPECTED_FILE':
                message = `Unexpected file field: ${err.field}`;
                break;
            default:
                message = err.message;
        }
        return res.status(400).json({
            success: false,
            message: message,
            errors: { [err.field || 'file']: err.message },
        });
    } else
        if (err) {
            return res.status(400).json({
                success: false,
                message: err.message || 'File upload error',
                errors: { [err.field || 'file']: err.message },
            });
        }
    next();
};

module.exports = { uploadMiddleware, handleMulterError };