const { sequelize, User, Referral, ReferralEarning, Wallet } = require("../models");
const referralService = require("../services/referralService");

const referralController = {

    applyReferral: async (req, res) => {
        try {
            const { referralCode } = req.body;
            const newUserId = req.user.id;

            const referrer = await User.findOne({
                where: { referral_code: referralCode }
            });

            if (!referrer) {
                return res.status(400).json({ success: false, message: "Invalid code" });
            }

            await referralService.rewardReferral(
                referrer.id,
                newUserId,
                100
            );

            res.json({ success: true });

        } catch (err) {
            console.log(err);
            res.status(500).json({ success: false });
        }
    },
    // Get my referral code + summary
    getMyReferral: async (req, res) => {
        try {
            const userId = req.user.id;

            const user = await User.findByPk(userId);

            const total = await ReferralEarning.sum("amount", {
                where: { referrer_id: userId }
            });

            const totalUsers = await Referral.count({
                where: { referrer_id: userId }
            });

            return res.json({
                success: true,
                data: {
                    referralCode: user.referral_code,
                    totalEarned: total || 0,
                    totalUsers
                }
            });

        } catch (err) {
            console.log(err);
            res.status(500).json({ success: false });
        }
    },

    // Get referral transactions
    getTransactions: async (req, res) => {
        try {
            const userId = req.user.id;

            const rows = await ReferralEarning.findAll({
                where: { referrer_id: userId },
                order: [["id", "DESC"]]
            });

            return res.json({ success: true, data: rows });
        } catch (err) {
            res.status(500).json({ success: false });
        }
    }

};

module.exports = referralController;