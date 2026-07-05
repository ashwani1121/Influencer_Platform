const { sequelize } = require("../config/db");
const UserIssue = require("../models/UserIssueModal");
const IssueType = require("../models/issueTypeModel");

const generateTicketNumber = async (userId) => {
    let ticket;
    let exists = true;

    while (exists) {
        const random = Math.random().toString(16).substring(2, 8);
        ticket = `#${random}(${userId})`;

        const found = await UserIssue.findOne({
            where: { ticket_number: ticket },
        });

        if (!found) exists = false;
    }

    return ticket;
};

const userIssueController = {

    // ================= CREATE ISSUE =================
    createIssue: async (req, res) => {
        const transaction = await sequelize.transaction();

        try {
            const user_id = req.user.id || req.user.userId;
            const { issue_type_id, message } = req.body;

            if (!user_id || !issue_type_id || !message) {
                return res.status(400).json({
                    success: false,
                    message: "All fields required",
                });
            }

            const ticket_number = await generateTicketNumber(user_id);

            const issue = await UserIssue.create(
                {
                    ticket_number,
                    user_id,
                    issue_type_id,
                    message,
                    status: "open",
                    created_at: new Date(),
                    updated_at: new Date(),
                },
                { transaction }
            );

            await transaction.commit();

            res.status(200).json({
                success: true,
                message: "Issue submitted successfully",
                data: issue,
            });

        } catch (err) {
            await transaction.rollback();
            console.error("createIssue error:", err);

            res.status(500).json({
                success: false,
                message: "Something went wrong",
            });
        }
    },

    // ================= GET ALL ISSUES (ADMIN) =================
    getAllIssues: async (req, res) => {
        try {
            const issues = await UserIssue.findAll({
                include: [
                    {
                        model: IssueType,
                        attributes: ["issue_type_name"],
                    },
                ],
                order: [["id", "DESC"]],
            });

            res.status(200).json({
                success: true,
                data: issues,
            });
        } catch (err) {
            console.error(err);
            res.status(500).json({
                success: false,
                message: "Failed to fetch issues",
            });
        }
    },

    // ================= GET USER ISSUES =================
    getUserIssues: async (req, res) => {
        try {
            const user_id  = req.user.id || req.user.userId;

            const issues = await UserIssue.findAll({
                where: { user_id },
                include: [{ model: IssueType }],
                order: [["id", "DESC"]],
            });

            res.json({
                success: true,
                data: issues,
            });
        } catch (err) {
            res.status(500).json({
                success: false,
                message: "Failed",
            });
        }
    },

    // ================= UPDATE STATUS (ADMIN) =================
    updateIssueStatus: async (req, res) => {
        const transaction = await sequelize.transaction();
        try {
            const { id } = req.params;
            const { status } = req.body;

            const issue = await UserIssue.findByPk(id, { transaction });

            if (!issue) {
                return res.status(404).json({
                    success: false,
                    message: "Issue not found",
                });
            }

            await issue.update(
                {
                    status,
                    updated_at: new Date(),
                },
                { transaction }
            );

            await transaction.commit();

            res.json({
                success: true,
                message: "Status updated",
            });
        } catch (err) {
            await transaction.rollback();
            res.status(500).json({
                success: false,
                message: "Error updating",
            });
        }
    },

    // ================= DELETE ISSUE =================
    deleteIssue: async (req, res) => {
        const transaction = await sequelize.transaction();
        try {
            const { id } = req.params;

            const issue = await UserIssue.findByPk(id, { transaction });

            if (!issue) {
                return res.status(404).json({
                    success: false,
                    message: "Not found",
                });
            }

            await issue.destroy({ transaction });
            await transaction.commit();

            res.json({
                success: true,
                message: "Deleted",
            });
        } catch (err) {
            await transaction.rollback();
            res.status(500).json({
                success: false,
                message: "Error deleting",
            });
        }
    },
};

module.exports = { userIssueController };