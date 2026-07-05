const { sequelize, BankDetails } = require("../models");

const BankDetailsController = {

  // Get bank details for logged-in user
  getBankDetails: async (req, res) => {
    try {
      const userId = req.user.id || req.user.userId;

      const bank = await BankDetails.findOne({
        where: { user_id: userId }
      });

      return res.status(200).json({
        success: true,
        message: "Bank details fetched",
        data: bank
      });

    } catch (err) {
      console.error("getBankDetails error:", err);
      res.status(500).json({
        success: false,
        message: "Failed to fetch bank details"
      });
    }
  },

  // Update bank details by bankId
  updateBankDetails: async (req, res) => {
    const transaction = await sequelize.transaction();
    try {
      const bankId = req.params.bankId;
      const { holder, account_number, ifsc, upi } = req.body;

      if (!holder || !account_number || !ifsc) {
        await transaction.rollback();
        return res.status(400).json({ success: false, message: 'Required fields missing' });
      }

      const bank = await BankDetails.findByPk(bankId);
      if (!bank) {
        await transaction.rollback();
        return res.status(404).json({ success: false, message: 'Bank record not found' });
      }

      const userId = req.user.userId || req.user.id;
      if (bank.user_id !== userId) {
        await transaction.rollback();
        return res.status(403).json({ success: false, message: 'Forbidden' });
      }

      await bank.update({
        account_holder: holder,
        account_number: account_number,
        ifsc_code: ifsc,
        upi_id: upi || null,
        updated_at: new Date()
      }, { transaction });

      await transaction.commit();
      return res.status(200).json({ success: true, message: 'Bank details updated', data: bank });
    } catch (err) {
      await transaction.rollback();
      console.error('updateBankDetails error:', err);
      return res.status(500).json({ success: false, message: 'Failed to update bank details' });
    }
  },

  // Create or update bank details
  saveBankDetails: async (req, res) => {
    const transaction = await sequelize.transaction();

    try {
      const userId = req.user.userId || req.user.id;
      const { holder, account_number, ifsc, upi } = req.body;

      if (!holder || !account_number || !ifsc) {
        await transaction.rollback();
        return res.status(400).json({
          success: false,
          message: "Required fields missing",
          received: { holder, account_number, ifsc, upi }
        });
      }

      // For creation: ensure user doesn't already have a bank record
      const existing = await BankDetails.findOne({ where: { user_id: userId } });
      if (existing) {
        await transaction.rollback();
        return res.status(400).json({
          success: false,
          message: 'Bank details already exist. Use PUT /:bankId to update.'
        });
      }

      // create
      const bank = await BankDetails.create({
        user_id: userId,
        account_holder: holder,
        account_number: account_number,
        ifsc_code: ifsc,
        upi_id: upi || null,
        created_at: new Date(),
        updated_at: new Date()
      }, { transaction });

      await transaction.commit();

      return res.status(200).json({
        success: true,
        message: "Bank details saved",
        data: bank
      });

    } catch (err) {
      await transaction.rollback();
      console.error("saveBankDetails error:", err);

      res.status(500).json({
        success: false,
        message: "Failed to save bank details"
      });
    }
  },

  // Delete bank details by bankId
  deleteBankDetails: async (req, res) => {
    const transaction = await sequelize.transaction();

    try {
      const bankId = req.params.bankId;

      const bank = await BankDetails.findByPk(bankId);

      if (!bank) {
        await transaction.rollback();
        return res.status(404).json({ success: false, message: 'Bank details not found' });
      }

      const userId = req.user.userId || req.user.id;
      if (bank.user_id !== userId) {
        await transaction.rollback();
        return res.status(403).json({ success: false, message: 'Forbidden' });
      }

      await bank.destroy({ transaction });
      await transaction.commit();

      return res.status(200).json({ success: true, message: 'Bank details deleted' });

    } catch (err) {
      await transaction.rollback();
      console.error('deleteBankDetails error:', err);
      res.status(500).json({ success: false, message: 'Failed to delete bank details' });
    }
  }
};

module.exports = BankDetailsController;