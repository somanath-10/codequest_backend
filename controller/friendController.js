import User from '../models/auth.js'

// The signed-in user always comes from the token (req.userid), never from the request body.

export const sendFriendRequest = async (req, res) => {
  const { toUserId } = req.body;
  const userId = String(req.userid);
  if (userId === toUserId) return res.status(400).json({ message: "Cannot send request to yourself" });

  try {
    const fromUser = await User.findById(userId);
    const toUser = await User.findById(toUserId);

    if (!fromUser || !toUser) return res.status(404).json({ message: "User not found" });

    if (fromUser.friends.includes(toUserId)) return res.status(400).json({ message: "Already friends" });

    if (fromUser.sentRequests.includes(toUserId)) return res.status(400).json({ message: "Request already sent" });

    await User.updateOne({ _id: userId }, { $addToSet: { sentRequests: toUser._id } });
    await User.updateOne({ _id: toUser._id }, { $addToSet: { receivedRequests: userId } });

    res.status(200).json({ message: "Friend request sent" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const acceptFriendRequest = async (req, res) => {
  const { fromUserId } = req.body;
  const userId = req.userid;
  try {
    const fromUser = await User.findById(fromUserId);
    if (!fromUser) return res.status(404).json({ message: "User not found" });

    // Only a request this user actually received can be accepted
    const accepted = await User.updateOne(
      { _id: userId, receivedRequests: fromUser._id },
      { $pull: { receivedRequests: fromUser._id, sentRequests: fromUser._id }, $addToSet: { friends: fromUser._id } }
    );
    if (!accepted.matchedCount) return res.status(404).json({ message: "Friend request not found" });

    await User.updateOne(
      { _id: fromUser._id },
      { $pull: { sentRequests: userId, receivedRequests: userId }, $addToSet: { friends: userId } }
    );

    res.status(200).json({ message: "Friend request accepted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const rejectFriendRequest = async (req, res) => {
  const { fromUserId } = req.body;
  const userId = req.userid;
  try {
    const fromUser = await User.findById(fromUserId);
    if (!fromUser) return res.status(404).json({ message: "User not found" });

    const rejected = await User.updateOne(
      { _id: userId, receivedRequests: fromUser._id },
      { $pull: { receivedRequests: fromUser._id } }
    );
    if (!rejected.matchedCount) return res.status(404).json({ message: "Friend request not found" });

    await User.updateOne({ _id: fromUser._id }, { $pull: { sentRequests: userId } });

    res.status(200).json({ message: "Friend request rejected" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const getfriendrequests = async (req, res) => {
  try {
    const user = await User.findById(req.userid)
      .select("sentRequests receivedRequests")
      .populate("sentRequests", "name")
      .populate("receivedRequests", "name");
    return res.status(200).json({
      success: true,
      user,
      message: "sent the credentials"
    })
  }
  catch (err) {
    return res.status(403).json({
      success: false,
      message: err.message
    })
  }
}
