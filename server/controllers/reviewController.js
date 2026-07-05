const { Review, User, sequelize, UserRole, Role, InfluencerDetails, SocialMediaAccount, WalletTransaction, Socialmedia, ContentCategory } = require("../models");
const { Op, fn, col } = require("sequelize")

const reviewController = {

  // ==========================================
  // CREATE REVIEW
  // ==========================================
  createReview: async (req, res) => {
    const transaction = await sequelize.transaction();
    try {
      const reviewerId = req.user.id;

      const {
        reviewed_user_id,
        star,
        description,
        type // advertiser | influencer
      } = req.body;

      if (!reviewed_user_id || !star) {
        await transaction.rollback();
        return res.status(400).json({
          success: false,
          message: "reviewed_user_id and star required"
        });
      }

      // prevent self review
      if (reviewerId === Number(reviewed_user_id)) {
        await transaction.rollback();
        return res.status(400).json({
          success: false,
          message: "You cannot review yourself"
        });
      }

      // prevent duplicate review
      const already = await Review.findOne({
        where: {
          reviewer_user_id: reviewerId,
          reviewed_user_id
        },
        transaction
      });

      if (already) {
        await transaction.rollback();
        return res.status(400).json({
          success: false,
          message: "You already reviewed this user"
        });
      }

      const review = await Review.create({
        reviewer_user_id: reviewerId,
        reviewed_user_id,
        star,
        description,
        type,
        created_at: new Date(),
        updated_at: new Date()
      }, { transaction });

      await transaction.commit();

      return res.json({
        success: true,
        message: "Review submitted",
        data: review
      });

    } catch (err) {
      await transaction.rollback();
      console.log(err);
      res.status(500).json({ success: false });
    }
  },

  // ==========================================
  // GET REVIEWS OF A USER
  // ==========================================
  getUserReviews: async (req, res) => {
    try {
      const { userId } = req.params;

      const reviews = await Review.findAll({
        where: { reviewed_user_id: userId },
        include: [
          {
            model: User,
            attributes: ["id", "name", "profile"],
            foreignKey: "reviewer_user_id"
          }
        ],
        order: [["id", "DESC"]]
      });

      const avg = await Review.findOne({
        attributes: [
          [sequelize.fn("AVG", sequelize.col("star")), "avgRating"],
          [sequelize.fn("COUNT", sequelize.col("id")), "total"]
        ],
        where: { reviewed_user_id: userId },
        raw: true
      });

      return res.json({
        success: true,
        data: {
          reviews,
          average: avg?.avgRating || 0,
          total: avg?.total || 0
        }
      });

    } catch (err) {
      console.log(err);
      res.status(500).json({ success: false });
    }
  },

  // ==========================================
  // MY GIVEN REVIEWS
  // ==========================================
  getMyReviews: async (req, res) => {
    try {
      const userId = req.user.id;

      const rows = await Review.findAll({
        where: { reviewer_user_id: userId },
        order: [["id", "DESC"]]
      });

      return res.json({
        success: true,
        data: rows
      });

    } catch (err) {
      res.status(500).json({ success: false });
    }
  },

  // ==========================================
  // GET ALL REVIEWS (ADMIN / PUBLIC)
  // ==========================================
  getAllReviews: async (req, res) => {
    try {

      // --------------------------------------------------
      // FETCH BY ROLE
      // --------------------------------------------------
      const fetchReviewsByRole = async (roleName) => {
        return await Review.findAll({
          subQuery: false,
          limit: 30,
          order: [["id", "DESC"]],

          include: [
            {
              model: User,
              as: "reviewer",
              attributes: ["id", "name", "profile"],
              required: true,

              include: [
                {
                  model: UserRole,
                  as: "userRoles",
                  required: true,
                  include: [
                    {
                      model: Role,
                      as: "role",
                      where: { role_name: roleName },
                      required: true
                    }
                  ]
                },

                {
                  model: InfluencerDetails,
                  as: "influencerDetails",
                  attributes: ["id", "user_id"],
                  required: false
                },

                {
                  model: SocialMediaAccount,
                  as: "socialAccounts",
                  attributes: ["id", "platform_id"],
                  required: false,
                  include: [
                    {
                      model: Socialmedia,
                      as: "platform",
                      attributes: ["id", "name"]
                    }
                  ]
                }
              ]
            },

            // 🔥 REVIEWED USER INCLUDE (NEW)
            {
              model: User,
              as: "reviewedUser",
              attributes: ["id", "name", "profile"],
              required: false,

              include: [
                {
                  model: InfluencerDetails,
                  as: "influencerDetails",
                  attributes: ["id", "user_id"],
                  required: false
                },
                {
                  model: SocialMediaAccount,
                  as: "socialAccounts",
                  attributes: ["id", "platform_id"],
                  required: false,
                  include: [
                    {
                      model: Socialmedia,
                      as: "platform",
                      attributes: ["id", "name"]
                    }
                  ]
                }
              ]
            }
          ]
        });
      };

      const [advertiserReviews, influencerReviews] = await Promise.all([
        fetchReviewsByRole("advertiser"),
        fetchReviewsByRole("influencer")
      ]);

      // --------------------------------------------------
      // HELPERS
      // --------------------------------------------------

      const getContentNames = async (userId) => {
        const row = await InfluencerDetails.findOne({
          where: { user_id: userId },
          attributes: ["content_preferences"]
        });

        if (!row || !row.content_preferences) return [];

        let ids = row.content_preferences;

        if (typeof ids === "string") {
          ids = JSON.parse(ids);
        }

        if (!Array.isArray(ids) || ids.length === 0) return [];

        const categories = await ContentCategory.findAll({
          where: { id: ids },
          attributes: ["category_name"]
        });

        return categories.map(c => c.category_name);
      };

      const getTotalEarnings = async (userId) => {
        const total = await WalletTransaction.sum("amount", {
          where: { user_id: userId, type: "CREDIT" }
        });
        return total || 0;
      };

      // --------------------------------------------------
      // FORMATTER
      // --------------------------------------------------

      const format = async (rows) => {
        return await Promise.all(rows.map(async (r) => {

          // ---------- REVIEWER ----------
          let reviewerContent = [];
          let reviewerEarnings = 0;
          let reviewerPlatforms = [];

          if (r.reviewer) {
            reviewerContent = await getContentNames(r.reviewer.id);
            reviewerEarnings = await getTotalEarnings(r.reviewer.id);
            reviewerPlatforms =
              r.reviewer.socialAccounts?.map(s => s.platform?.name).filter(Boolean) || [];
          }

          // ---------- REVIEWED USER ----------
          let reviewedContent = [];
          let reviewedEarnings = 0;
          let reviewedPlatforms = [];

          if (r.reviewedUser) {
            reviewedContent = await getContentNames(r.reviewedUser.id);
            reviewedEarnings = await getTotalEarnings(r.reviewedUser.id);
            reviewedPlatforms =
              r.reviewedUser.socialAccounts?.map(s => s.platform?.name).filter(Boolean) || [];
          }

          return {
            id: r.id,
            star: r.star,
            title: r.title,
            description: r.description,
            created_at: r.created_at,

            reviewer: r.reviewer
              ? {
                id: r.reviewer.id,
                name: r.reviewer.name,
                profile: r.reviewer.profile,
                content_preferences: reviewerContent,
                platforms_linked: reviewerPlatforms,
                total_earnings: reviewerEarnings
              }
              : null,

            reviewed_user: r.reviewedUser
              ? {
                id: r.reviewedUser.id,
                name: r.reviewedUser.name,
                profile: r.reviewedUser.profile,
                content_preferences: reviewedContent,
                platforms_linked: reviewedPlatforms,
                total_earnings: reviewedEarnings
              }
              : null
          };
        }));
      };

      // --------------------------------------------------
      // STATS
      // --------------------------------------------------

      const calculateStats = (rows) => {
        if (!rows.length) {
          return {
            total_reviews: 0,
            average_rating: 0,
            average_percentage: 0
          };
        }

        const totalReviews = rows.length;
        const totalStars = rows.reduce((sum, r) => sum + (r.star || 0), 0);
        const avgRating = totalStars / totalReviews;

        return {
          total_reviews: totalReviews,
          average_rating: Number(avgRating.toFixed(1)),
          average_percentage: Math.round((avgRating / 5) * 100)
        };
      };

      // --------------------------------------------------
      // FINAL
      // --------------------------------------------------

      const advertiserFormatted = await format(advertiserReviews);
      const influencerFormatted = await format(influencerReviews);

      const advertiserStats = calculateStats(advertiserReviews);
      const influencerStats = calculateStats(influencerReviews);

      return res.json({
        success: true,
        data: {
          advertiser: {
            reviews: advertiserFormatted,
            stats: advertiserStats
          },
          influencer: {
            reviews: influencerFormatted,
            stats: influencerStats
          }
        }
      });

    } catch (err) {
      console.log(err);
      res.status(500).json({ success: false });
    }
  }
}

module.exports = reviewController;