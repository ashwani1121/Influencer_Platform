const dotenv                = require('dotenv');
dotenv.config();
const express               = require('express');
const cors                  = require('cors');
const path                  = require('path');
const { sequelize }         = require('./config/db');
const { connectRedis }      = require('./services/redis');
const authRoutes            = require('./routes/auth');
const apiRoutes             = require('./routes/api');
const permissionRoutes      = require('./routes/permission');
const roleRoutes            = require('./routes/role');
const contentCatRoutes      = require('./routes/contentCat');
const languageRoutes        = require('./routes/language');
const socialmediaRoutes     = require('./routes/socialmedia');
const campaignsRoutes       = require('./routes/campaigns');
const campaignsAppRoutes    = require('./routes/campaignApplications');
const BankDetailsRoutes     = require('./routes/bankDetailsRoutes');
const referralRoutes        = require('./routes/referral');
const configRoutes          = require("./routes/configuration");
const issueTypeRoutes       = require("./routes/issueType");
const userIssueRoutes       = require('./routes/userIssue')
const reviewRoutes          = require('./routes/review')

const app               = express();

// Middleware
app.use(express.json());
app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://192.168.0.125:5173',
    "https://admin.reelsreward.net", 
    "https://www.reelsreward.net"
  ],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
}));


// Serve static files (user-generated files)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Serve static public assets (frontend files, logos, etc.)
app.use('/public', express.static(path.join(__dirname, 'public')));

// Mount routes
app.use('/api', apiRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/permission', permissionRoutes); 
app.use('/api/role', roleRoutes);
app.use('/api/content-categories', contentCatRoutes);
app.use('/api/languages', languageRoutes);
app.use('/api/socialmedia', socialmediaRoutes);
app.use('/api/campaigns', campaignsRoutes);
app.use('/api/campaign-applications', campaignsAppRoutes);
app.use('/api/bank-details', BankDetailsRoutes);
app.use('/api/referral', referralRoutes);
app.use("/api/configuration", configRoutes);
app.use("/api/issue-types", issueTypeRoutes);
app.use("/api/issues", userIssueRoutes);
app.use("/api/reviews", reviewRoutes);

// 404 handler (must be after all routes)
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Route not found'
    });
});

// Connect to database, Redis and start server
const startServer = async () => {
    try{
        // Connect to MySQL
        await sequelize.authenticate();
        console.log('✅ Database connected');
        await sequelize.sync({ alter: process.env.NODE_ENV !== 'production' });
        
        // Connect to Redis
        await connectRedis();
        console.log('✅ Redis connected');
        
        // Start server
        const port = process.env.PORT || 5000;
        app.listen(port, '0.0.0.0', () => {
            console.log(`✅ Server running on port ${port}`);
        });
    }catch(err){
        console.error('❌ Startup error:', err);
        process.exit(1);
    }
};
startServer();