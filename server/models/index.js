const { sequelize, Sequelize }  = require('../config/db');
const User                      = require('./userModel');
const Role                      = require('./roleModel');
const UserRole                  = require('./userRoleModel');
const Permission                = require('./permissionModel');
const RefreshToken              = require('./refreshTokenModel');
const ContentCategory           = require('./contentCatModel');
const Language                  = require('./languageModel');
const Socialmedia               = require('./socialmediaModel');
const SocialMediaAccount        = require('./socialMediaAccountModel');
const Campaign                  = require('./campaignModel');
const CampaignInfluencer        = require('./campaignInfluencerModel');
const InfluencerDetails         = require('./influencerDetailsModel');
const BankDetails               = require('./BankDetailsModel');
const Referral                  = require("./ReferralModal");
const Wallet                    = require("./WalletModal");
const WalletTransaction         = require("./WalletTransactionModal");
const Configuration             = require('./ConfigurationModal')
const IssueType                 = require('./issueTypeModel')
const UserIssue                 = require("./UserIssueModal");
const Review                    = require('./reviewModal');

// ==============================================
// USER <-> ROLE (Many-to-Many through UserRole)
// ==============================================
User.belongsToMany(Role, {
    through: UserRole,
    foreignKey: 'user_id',
    otherKey: 'role_id',
    as: 'roles'
});

Role.belongsToMany(User, {
    through: UserRole,
    foreignKey: 'role_id',
    otherKey: 'user_id',
    as: 'users'
});

// ==============================================
// USERROLE DIRECT ASSOCIATIONS
// ==============================================
UserRole.belongsTo(User, {
    foreignKey: 'user_id',
    as: 'user'
});

UserRole.belongsTo(Role, {
    foreignKey: 'role_id',
    as: 'role'
});

User.hasMany(UserRole, {
    foreignKey: 'user_id',
    as: 'userRoles'
});

Role.hasMany(UserRole, {
    foreignKey: 'role_id',
    as: 'userRoles'
});

// ==============================================
// ROLE <-> PERMISSION (One-to-Many)
// ==============================================
Role.hasMany(Permission, {
    foreignKey: 'role_id',
    as: 'permissions'
});

Permission.belongsTo(Role, {
    foreignKey: 'role_id',
    as: 'role'
});

// ==============================================
// USER <-> PERMISSION (Audit Fields)
// ==============================================
Permission.belongsTo(User, {
    foreignKey: 'created_by',
    as: 'creator'
});

User.hasMany(Permission, {
    foreignKey: 'created_by',
    as: 'createdPermissions'
});

Permission.belongsTo(User, {
    foreignKey: 'updated_by',
    as: 'updater'
});

User.hasMany(Permission, {
    foreignKey: 'updated_by',
    as: 'updatedPermissions'
});

// ==============================================
// USER <-> REFRESH TOKEN (One-to-Many)
// ==============================================
User.hasMany(RefreshToken, {
    foreignKey: 'user_id',
    as: 'refreshTokens'
});

RefreshToken.belongsTo(User, {
    foreignKey: 'user_id',
    as: 'user'
});

// ==============================================
// REFRESH TOKEN AUDIT FIELDS
// ==============================================
RefreshToken.belongsTo(User, {
    foreignKey: 'created_by',
    as: 'creator'
});

User.hasMany(RefreshToken, {
    foreignKey: 'created_by',
    as: 'createdRefreshTokens'
});

RefreshToken.belongsTo(User, {
    foreignKey: 'updated_by',
    as: 'updater'
});

User.hasMany(RefreshToken, {
    foreignKey: 'updated_by',
    as: 'updatedRefreshTokens'
});

// ==============================================
// CONTENT CATEGORY <-> USER (Audit Fields)
// ==============================================
ContentCategory.belongsTo(User, {
    foreignKey: 'created_by',
    as: 'creator'
});

User.hasMany(ContentCategory, {
    foreignKey: 'created_by',
    as: 'createdCategories'
});

ContentCategory.belongsTo(User, {
    foreignKey: 'updated_by',
    as: 'updater'
});

User.hasMany(ContentCategory, {
    foreignKey: 'updated_by',
    as: 'updatedCategories'
});

// ==============================================
// LANGUAGE <-> USER (Audit Fields)
// ==============================================
Language.belongsTo(User, {
    foreignKey: 'created_by',
    as: 'creator'
});

User.hasMany(Language, {
    foreignKey: 'created_by',
    as: 'createdLanguages'
});

Language.belongsTo(User, {
    foreignKey: 'updated_by',
    as: 'updater'
});

User.hasMany(Language, {
    foreignKey: 'updated_by',
    as: 'updatedLanguages'
});

// ==============================================
// SOCIALMEDIA <-> USER (Audit Fields)
// ==============================================
Socialmedia.belongsTo(User, {
    foreignKey: 'created_by',
    as: 'creator'
});

User.hasMany(Socialmedia, {
    foreignKey: 'created_by',
    as: 'createdSocialmedia'
});

Socialmedia.belongsTo(User, {
    foreignKey: 'updated_by',
    as: 'updater'
});

User.hasMany(Socialmedia, {
    foreignKey: 'updated_by',
    as: 'updatedSocialmedia'
});

// ==============================================
// USER <-> SOCIAL MEDIA ACCOUNTS
// ==============================================
User.hasMany(SocialMediaAccount, {  
    foreignKey: 'user_id',
    as: 'socialAccounts'
});

Socialmedia.hasMany(SocialMediaAccount, {  
    foreignKey: 'platform_id',
    as: 'accounts'
});

SocialMediaAccount.belongsTo(User, {
    foreignKey: 'user_id',
    as: 'user'
});

SocialMediaAccount.belongsTo(Socialmedia, {
    foreignKey: 'platform_id',
    as: 'platform'
});

// ==============================================
// CAMPAIGN ASSOCIATIONS
// ==============================================

// Campaign -> User (Creator/Updater)
Campaign.belongsTo(User, {
    foreignKey: 'created_by',
    as: 'creator'
});

User.hasMany(Campaign, {
    foreignKey: 'created_by',
    as: 'createdCampaigns'
});

Campaign.belongsTo(User, {
    foreignKey: 'updated_by',
    as: 'updater'
});

User.hasMany(Campaign, {
    foreignKey: 'updated_by',
    as: 'updatedCampaigns'
});

// ==============================================
// CAMPAIGN -> PLATFORM & LANGUAGE (REMOVED)
// ==============================================
// NOTE: The following associations have been REMOVED because campaigns now use
// JSON arrays (social_media_platforms and languages) instead of single foreign keys.
// The old single foreign key columns (social_media_platform_id, language_id) are
// deprecated but kept for backward compatibility during migration.
//
// REMOVED ASSOCIATIONS:
// - Campaign.belongsTo(Socialmedia, { foreignKey: 'social_media_platform_id', as: 'platform' })
// - Socialmedia.hasMany(Campaign, { foreignKey: 'social_media_platform_id', as: 'campaigns' })
// - Campaign.belongsTo(Language, { foreignKey: 'language_id', as: 'language' })
// - Language.hasMany(Campaign, { foreignKey: 'language_id', as: 'campaigns' })
//
// Platform and language data is now populated manually in the controller using the
// social_media_platforms and languages JSON arrays.

// Campaign -> Content Category
Campaign.belongsTo(ContentCategory, {
    foreignKey: 'content_category_id',
    as: 'category'
});

ContentCategory.hasMany(Campaign, {
    foreignKey: 'content_category_id',
    as: 'campaigns'
});

// ==============================================
// CAMPAIGN <-> INFLUENCER (Many-to-Many through CampaignInfluencer)
// ==============================================
Campaign.belongsToMany(User, {
    through: CampaignInfluencer,
    foreignKey: 'campaign_id',
    otherKey: 'influencer_id',
    as: 'influencers'
});

User.belongsToMany(Campaign, {
    through: CampaignInfluencer,
    foreignKey: 'influencer_id',
    otherKey: 'campaign_id',
    as: 'participatingCampaigns'
});

// Direct associations for CampaignInfluencer
CampaignInfluencer.belongsTo(Campaign, {
    foreignKey: 'campaign_id',
    as: 'campaign'
});

Campaign.hasMany(CampaignInfluencer, {
    foreignKey: 'campaign_id',
    as: 'campaignInfluencers'
});

CampaignInfluencer.belongsTo(User, {
    foreignKey: 'influencer_id',
    as: 'influencer'
});

User.hasMany(CampaignInfluencer, {
    foreignKey: 'influencer_id',
    as: 'influencerCampaigns'
});

// ==============================================
// USER <-> INFLUENCER DETAILS (One-to-One)
// ==============================================
User.hasOne(InfluencerDetails, {
    foreignKey: 'user_id',
    as: 'influencerDetails'
});

InfluencerDetails.belongsTo(User, {
    foreignKey: 'user_id',
    as: 'user'
});

// ==============================================
// INFLUENCER DETAILS <-> LANGUAGE
// ==============================================
InfluencerDetails.belongsTo(Language, {
    foreignKey: 'language_id',
    as: 'language'
});

Language.hasMany(InfluencerDetails, {
    foreignKey: 'language_id',
    as: 'influencers'
});

// ==============================================
// INFLUENCER DETAILS AUDIT FIELDS
// ==============================================
InfluencerDetails.belongsTo(User, {
    foreignKey: 'created_by',
    as: 'creator'
});

User.hasMany(InfluencerDetails, {
    foreignKey: 'created_by',
    as: 'createdInfluencerDetails'
});

InfluencerDetails.belongsTo(User, {
    foreignKey: 'updated_by',
    as: 'updater'
});

User.hasMany(InfluencerDetails, {
    foreignKey: 'updated_by',
    as: 'updatedInfluencerDetails'
});

// ==============================================
// USER <-> BANK DETAILS (One-to-One)
// ==============================================
User.hasOne(BankDetails, {
    foreignKey: 'user_id',
    as: 'bankDetails'
});

BankDetails.belongsTo(User, {
    foreignKey: 'user_id',
    as: 'user'
});

// ==============================================
// USER <-> REFERRALS (One-to-Many)
// ==============================================

User.hasMany(Referral, {
  foreignKey: "referrer_id",
  as: "givenReferrals"
});

User.hasMany(Referral, {
  foreignKey: "referred_user_id",
  as: "receivedReferrals"
});

Referral.belongsTo(User, {
  foreignKey: "referrer_id",
  as: "referrer"
});

Referral.belongsTo(User, {
  foreignKey: "referred_user_id",
  as: "referredUser"
});

// ==============================================
// USER ↔ WALLET  (one-to-one)
// ==============================================
User.hasOne(Wallet, {
  foreignKey: "user_id",
  as: "wallet"
});

Wallet.belongsTo(User, {
  foreignKey: "user_id",
  as: "user"
});

// ==============================================
// USER ↔ WALLET TRANSACTIONS (one-to-many)
// ==============================================
User.hasMany(WalletTransaction, {
  foreignKey: "user_id",
  as: "walletTransactions"
});

WalletTransaction.belongsTo(User, {
  foreignKey: "user_id",
  as: "user"
});

// ==============================================
// USER ↔ Issue TRANSACTIONS (one-to-many)
// ==============================================
IssueType.hasMany(UserIssue, {
  foreignKey: "issue_type_id",
});

UserIssue.belongsTo(IssueType, {
  foreignKey: "issue_type_id",
});

// ==============================================
// USER ↔ REVIEWS (who gives review)
// ==============================================
User.hasMany(Review, {
  foreignKey: "created_by",
  as: "givenReviews"
});

Review.belongsTo(User, {
  foreignKey: "created_by",
  as: "reviewer"
});


// ==============================================
// USER ↔ REVIEWS (who receives review)
// ==============================================
User.hasMany(Review, {
  foreignKey: "review_id",
  as: "receivedReviews"
});

Review.belongsTo(User, {
  foreignKey: "review_id",
  as: "reviewedUser"
});
 
// ==============================================
// EXPORT ALL MODELS
// ==============================================
module.exports = {
    sequelize,
    Sequelize,
    Op: Sequelize.Op,
    User,
    Role,
    UserRole,
    Permission,
    RefreshToken,
    ContentCategory,
    Language,
    Socialmedia,
    SocialMediaAccount,
    Campaign,
    CampaignInfluencer,
    InfluencerDetails,
    BankDetails,
    Referral,
    Wallet,
    WalletTransaction,
    Configuration,
    IssueType,
    UserIssue,
    Review
};