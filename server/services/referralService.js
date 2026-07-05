const { Referral, Wallet, WalletTransaction, Configuration } = require("../models");

async function applyReferral({ referrerId, newUserId, transaction }) {

  // get config
  const config = await Configuration.findOne({ transaction });
  if (!config) return;

  // UPDATED FIELD NAMES
  const referrerAmount = Number(config.referred_id_amount || 0);
  const newUserAmount  = Number(config.referred_user_id_amount || 0);

  // nothing to reward
  if (referrerAmount <= 0 && newUserAmount <= 0) return;

  // prevent duplicate reward
  const exists = await Referral.findOne({
    where: { referred_user_id: newUserId },
    transaction
  });
  if (exists) return;

  // create referral relation
  const referral = await Referral.create({
    referrer_id: referrerId,
    referred_user_id: newUserId,
    created_at: new Date()
  }, { transaction });

  // ================= REFERRER =================
  if (referrerAmount > 0) {

    let wallet = await Wallet.findOne({
      where: { user_id: referrerId },
      transaction
    });

    if (!wallet) {
      wallet = await Wallet.create({
        user_id: referrerId,
        balance: 0,
        created_at: new Date(),
        updated_at: new Date()
      }, { transaction });
    }

    const before = Number(wallet.balance);
    const after  = before + referrerAmount;

    wallet.balance = after;
    await wallet.save({ transaction });

    await WalletTransaction.create({
      user_id: referrerId,
      amount: referrerAmount,
      type: "CREDIT",
      source: "REFERRAL",
      reference_id: referral.id,
      balance_before: before,
      balance_after: after,
      created_at: new Date()
    }, { transaction });
  }

  // ================= NEW USER =================
  if (newUserAmount > 0) {

    let wallet = await Wallet.findOne({
      where: { user_id: newUserId },
      transaction
    });

    if (!wallet) {
      wallet = await Wallet.create({
        user_id: newUserId,
        balance: 0,
        created_at: new Date(),
        updated_at: new Date()
      }, { transaction });
    }

    const before = Number(wallet.balance);
    const after  = before + newUserAmount;

    wallet.balance = after;
    await wallet.save({ transaction });

    await WalletTransaction.create({
      user_id: newUserId,
      amount: newUserAmount,
      type: "CREDIT",
      source: "REFERRAL",
      reference_id: referral.id,
      balance_before: before,
      balance_after: after,
      created_at: new Date()
    }, { transaction });
  }
}

module.exports = { applyReferral };