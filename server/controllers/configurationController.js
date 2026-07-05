const { sequelize }           = require('../models');
const { Configuration }       = require('../models');
const configurationController = {

    // GET CONFIGURATION
    getConfiguration: async (req, res) => {
        try{
            const config = await Configuration.findOne({
                order: [['id', 'DESC']]
            });
            if(!config){
                return res.status(404).json({
                    success: false,
                    message: 'Configuration not found'
                });
            }
            return res.status(200).json({
                success: true,
                message: 'Configuration fetched successfully',
                data: config
            });
        }catch(err){
            console.error('getConfiguration error:', err);
            res.status(500).json({
                success: false,
                message: 'Something went wrong. Please try again later!'
            });
        }
    },

    // UPDATE CONFIGURATION 
    updateConfiguration: async (req, res) => {
        const transaction = await sequelize.transaction();
        try{
            const {
                role,
                referred_id_amount,
                referred_user_id_amount,
                privacy_policy,
                terms_and_conditions,
                data_deletion_policy
            } = req.body;
            if(!role){
                await transaction.rollback();
                return res.status(400).json({
                    success: false,
                    message: "Role is required"
                });
            }
            let config = await Configuration.findOne({
                where: { role },
                transaction
            });
            if(!config){
                config = await Configuration.create({
                    role,
                    referred_id_amount      : referred_id_amount ?? 0,
                    referred_user_id_amount : referred_user_id_amount ?? 0,
                    privacy_policy          : privacy_policy ?? null,
                    terms_and_conditions    : terms_and_conditions ?? null,
                    data_deletion_policy    : data_deletion_policy ?? null,
                    created_at              : new Date(),
                    updated_at              : new Date()
                }, { transaction });
                await transaction.commit();
                return res.status(200).json({
                    success: true,
                    message: "Configuration created successfully",
                    data: config
                });
            }
            let bannerImagesJson   = config.banner_images || [];
            if(req.files?.length > 0 || req.body.existing !== undefined){
                const fs           = require("fs");
                const path         = require("path");
                const bannerFolder = path.join(process.cwd(), "uploads/banner");
                let parsedDb       = [];
                try{
                    parsedDb       = typeof config.banner_images === "string" ? JSON.parse(config.banner_images || "[]") : config.banner_images || [];
                }catch(e){
                    console.log("❌ Failed parsing DB banner_images:", e);
                    parsedDb       = [];
                }
                const oldImages    = parsedDb.map(i => i.path);
                let existing       = [];
                if(req.body.existing){
                    try{
                        existing   = JSON.parse(req.body.existing);
                    }catch(e){
                        console.log("❌ Failed parsing existing:", e);
                        existing   = [];
                    }
                }
                oldImages.forEach(file => {
                    if(!existing.includes(file)){
                        const filePath = path.join(bannerFolder, file);
                        if(fs.existsSync(filePath)){
                            fs.unlinkSync(filePath);
                        }else{
                            console.log("⚠️ File not found on disk:", filePath);
                        }
                    }else{
                        console.log("✔️ Keeping:", file);
                    }
                });
                const newImages = [];
                existing.forEach(name => {
                    newImages.push({
                        path    : name,
                        title   : "",
                        enabled : true
                    });
                });
                (req.files || []).forEach(file => {
                    newImages.push({
                        path    : file.filename,
                        title   : "",
                        enabled : true
                    });
                });
                bannerImagesJson = newImages;
            }
            await config.update({
                referred_id_amount      : referred_id_amount !== undefined ? referred_id_amount : config.referred_id_amount,
                referred_user_id_amount : referred_user_id_amount !== undefined ? referred_user_id_amount: config.referred_user_id_amount,
                privacy_policy          : privacy_policy !== undefined? privacy_policy: config.privacy_policy,  
                terms_and_conditions    : terms_and_conditions !== undefined? terms_and_conditions: config.terms_and_conditions,
                data_deletion_policy    : data_deletion_policy !== undefined? data_deletion_policy: config.data_deletion_policy,
                banner_images           : bannerImagesJson,
                updated_at              : new Date()
            }, { transaction });
            await transaction.commit();
            return res.status(200).json({
                success: true,
                message: "Configuration updated successfully",
                data: config
            });
        }catch(err){
            await transaction.rollback();
            console.error("updateConfiguration error:", err);
            res.status(500).json({
                success: false,
                message: "Something went wrong. Please try again later!"
            });
        }
    }
};
module.exports = configurationController;