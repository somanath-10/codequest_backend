import User from '../models/auth.js';

export const getLoginHistory = async (req, res) => {
  try {
    const user = await User.findById(req.userid);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }


    res.json({ success: true, loginHistory: user.loginHistory || [] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Failed to fetch login history' });
  }
};
