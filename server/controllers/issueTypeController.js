const { sequelize } = require("../models");
const { IssueType } = require("../models");

const issueController = {

  // ================= GET ALL =================
  getIssueTypes: async (req, res) => {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;
      const offset = (page - 1) * limit;

      const { rows, count } = await IssueType.findAndCountAll({
        where: { status: 1 },
        limit,
        offset,
        order: [["id", "DESC"]],
      });

      return res.status(200).json({
        success: true,
        message: "Issue types fetched successfully",
        data: {
          issueTypes: rows,
          total: count,
          page,
          limit,
        },
      });
    } catch (err) {
      console.error("getIssueTypes error:", err);
      res.status(500).json({
        success: false,
        message: "Something went wrong",
      });
    }
  },

  // ================= CREATE =================
  createIssueType: async (req, res) => {
    const transaction = await sequelize.transaction();

    try {
      const { issue_type_name } = req.body;

      if (!issue_type_name) {
        return res.status(400).json({
          success: false,
          message: "Issue type name required",
        });
      }

      const item = await IssueType.create(
        {
          issue_type_name,
          status: 1,
          created_at: new Date(),
          updated_at: new Date(),
        },
        { transaction }
      );

      await transaction.commit();

      return res.status(200).json({
        success: true,
        message: "Issue type created successfully",
        data: item,
      });
    } catch (err) {
      await transaction.rollback();
      console.error("createIssueType error:", err);

      res.status(500).json({
        success: false,
        message: "Something went wrong",
      });
    }
  },

  // ================= UPDATE =================
  updateIssueType: async (req, res) => {
    const transaction = await sequelize.transaction();

    try {
      const { id } = req.params;
      const { issue_type_name, status } = req.body;

      const item = await IssueType.findByPk(id, { transaction });

      if (!item) {
        return res.status(404).json({
          success: false,
          message: "Issue type not found",
        });
      }

      await item.update(
        {
          issue_type_name,
          status,
          updated_at: new Date(),
        },
        { transaction }
      );

      await transaction.commit();

      return res.status(200).json({
        success: true,
        message: "Issue type updated successfully",
        data: item,
      });
    } catch (err) {
      await transaction.rollback();
      console.error("updateIssueType error:", err);

      res.status(500).json({
        success: false,
        message: "Something went wrong",
      });
    }
  },

  // ================= DELETE =================
  deleteIssueType: async (req, res) => {
    const transaction = await sequelize.transaction();

    try {
      const { id } = req.params;

      const item = await IssueType.findByPk(id, { transaction });

      if (!item) {
        return res.status(404).json({
          success: false,
          message: "Issue type not found",
        });
      }

      await item.destroy({ transaction });
      await transaction.commit();

      return res.status(200).json({
        success: true,
        message: "Issue type deleted successfully",
      });
    } catch (err) {
      await transaction.rollback();
      console.error("deleteIssueType error:", err);

      res.status(500).json({
        success: false,
        message: "Something went wrong",
      });
    }
  },
};

module.exports = { issueController };