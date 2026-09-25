import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import {Bell,BellOff,Menu,X,Search,SearchX,} from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import { useUser } from "../Context/userContext";
import Logo from "../assets/Logo.png";

import Sidebar from "../components/Sidebar.jsx";
import MessageBox from "../components/Messagebox.jsx";

const api = axios.create({
  baseURL: "http://localhost:3000/api",
  withCredentials: true,
});

const getInitials = (fullName) => {
  if (!fullName) return "";

  return fullName
    .trim()
    .split(" ")
    .slice(0, 2)
    .map((name) => name[0].toUpperCase())
    .join("");
};

const Avatar = ({ user }) => {
  const [imageLoaded, setImageLoaded] = useState(false);

  if (!user?.profileImageUrl) {
    return (
      <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center font-semibold text-blue-600 shrink-0">
        {getInitials(user?.fullName)}
      </div>
    );
  }

  return (
    <div className="relative w-10 h-10 rounded-full overflow-hidden bg-slate-100 shrink-0">
      {!imageLoaded && (
        <div className="absolute inset-0 bg-slate-200 animate-pulse" />
      )}

      <img
        src={user.profileImageUrl}
        alt={user.fullName}
        loading="lazy"
        onLoad={() => setImageLoaded(true)}
        onError={() => setImageLoaded(false)}
        className={`w-full h-full object-cover transition-opacity duration-200 ${
          imageLoaded ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  );
};
const GroupAvatar = ({ group }) => {
  const members = group?.members || [];
  const avatarMembers = members.slice(0, 2);

  return (
    <div className="group relative w-11 h-11 shrink-0 rounded-full ring-2 ring-gray-300 hover:ring-white transition-colors duration-200">
      {avatarMembers[0] && (
        <div className="absolute left-1 top-1 z-10 rounded-full">
          <div className="scale-[0.72] origin-top-left">
            <Avatar user={avatarMembers[0]} />
          </div>
        </div>
      )}

      {avatarMembers[1] && (
        <div className="absolute right-1 bottom-1 z-20 rounded-full">
          <div className="scale-[0.72] origin-bottom-right">
            <Avatar user={avatarMembers[1]} />
          </div>
        </div>
      )}
    </div>
  );
};

const STATUS_LABEL = {
  friends: "Friends",
  pending_sent: "Cancel Request",
  pending_received: "Respond",
};

const STATUS_STYLE = {
  friends: "text-green-600 cursor-default",
  pending_sent: "text-gray-500 hover:text-gray-700 cursor-pointer",
  pending_received: "text-teal-600 cursor-default",
};

const DEFAULT_STYLE = "text-teal-600 hover:text-teal-700 cursor-pointer";

const getLastMessageLabel = (text, messageType) =>
  text ||
  (messageType === "image"
    ? " Image"
    : messageType === "file"
    ? " File"
    : "");

const Home = () => {
  const { user } = useUser();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedChat, setSelectedChat] = useState(null);
  const [chats, setChats] = useState([]);
  const [groups, setGroups] = useState([]);
  const [messages, setMessages] = useState([]);


  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

 
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [selectedNotification, setSelectedNotification] = useState(null);

 
  const [friends, setFriends] = useState([]);
  const [friendsLoading, setFriendsLoading] = useState(false);

 
  const [typingUsers, setTypingUsers] = useState({});
  const [onlineUsers, setOnlineUsers] = useState([]);

  const socketRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const selectedChatRef = useRef(null);

  useEffect(() => {
    selectedChatRef.current = selectedChat;
  }, [selectedChat]);

 
  const fetchFriends = async () => {
    setFriendsLoading(true);
    try {
      const { data } = await api.get("/auth/friends");
      const sortedFriends = [...(data.friends || [])].sort((a, b) =>
        (a.fullName || "").localeCompare(b.fullName || "", undefined, {
          sensitivity: "base",
        })
      );
      setFriends(sortedFriends);
    } catch (error) {
      console.error("Failed to fetch friends:", error);
      toast.error(error.response?.data?.message || "Failed to load friends");
      setFriends([]);
    } finally {
      setFriendsLoading(false);
    }
  };

  useEffect(() => {
    if (user?._id) {
      fetchFriends();
    }
  }, [user?._id]);

  
  const handleCreateGroup = async ({ name, members }) => {
    try {
      
      const { data } = await api.post("/auth/message/group", {
        name,
        members,
      });
      
      if (data.success) {
        toast.success("Group created successfully!");
        getChats();
      } else {
        toast.error(data.message || "Failed to create group");
      }
    } catch (error) {
      console.error("Create group error:", error);
      toast.error(error.response?.data?.message || "Failed to create group");
    }
  };

  const getGroups = async () => {
  try {
    const { data } = await api.get("/auth/message/groups");

    if (data.success) {
      setGroups(data.groups);
    } else {
      toast.error(data.message || "Failed to fetch groups");
    }
  } catch (error) {
    console.error("Get groups error:", error);

    toast.error(
      error.response?.data?.message || "Failed to fetch groups"
    );
  }
};

  
  useEffect(() => {
    if (!search.trim()) {
      setSearchResults([]);
      setSearchOpen(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setSearchLoading(true);

        const { data } = await api.get("/auth/users/search", {
          params: { query: search.trim() },
        });

        const usersWithStatus = await Promise.all(
          data.users.map(async (u) => {
            try {
              const { data: statusData } = await api.get(
                `/auth/status/${u._id}`
              );

              return {
                ...u,
                friendshipStatus: statusData.status,
                friendshipId: statusData.friendshipId,
              };
            } catch (error) {
              return { ...u, friendshipStatus: "none" };
            }
          })
        );

        setSearchResults(usersWithStatus);
        setSearchOpen(true);
      } catch (error) {
        console.error("Search error:", error);
        setSearchResults([]);
      } finally {
        setSearchLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [search]);

  const handleSendFriendRequest = async (recipientId) => {
    try {
      await api.post(`/auth/send-request/${recipientId}`);
      toast.success("Friend request sent!");

      setSearchResults((prev) =>
        prev.map((u) =>
          u._id === recipientId
            ? { ...u, friendshipStatus: "pending_sent" }
            : u
        )
      );
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to send friend request"
      );
    }
  };

  const handleCancelFriendRequest = async (friendshipId, userId) => {
    try {
      if (!friendshipId) {
        toast.error("Friendship not found");
        return;
      }

      await api.delete(`/auth/cancel-request/${friendshipId}`);
      toast.success("Friend request cancelled");

      setSearchResults((prev) =>
        prev.map((u) =>
          u._id === userId
            ? { ...u, friendshipStatus: "none", friendshipId: null }
            : u
        )
      );
    } catch (error) {
      console.error("Cancel request error:", error);
      toast.error(
        error.response?.data?.message || "Failed to cancel friend request"
      );
    }
  };

  const handleSearchRowClick = (u) => {
    if (u.friendshipStatus !== "friends") return;

    setSelectedChat(u);
    setSearch("");
    setSearchOpen(false);
  };

  const handleSearchActionClick = (e, u) => {
    e.stopPropagation();

    if (u.friendshipStatus === "none") {
      handleSendFriendRequest(u._id);
    }

    if (u.friendshipStatus === "pending_sent") {
      handleCancelFriendRequest(u.friendshipId, u._id);
    }
  };


  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const { data } = await api.get("/auth/notifications");
        setNotifications(data.notifications);
        setUnreadCount(
          data.notifications.filter((notification) => !notification.seen).length
        );
      } catch (error) {
        console.error("Failed to fetch notifications:", error);
      }
    };

    if (user?._id) {
      fetchNotifications();
    }
  }, [user]);

  const handleNotificationClick = async (notification) => {
    try {
      if (!notification.seen) {
        await api.put(`/auth/notifications/${notification._id}/seen`);

        setNotifications((prev) =>
          prev.map((item) =>
            item._id === notification._id ? { ...item, seen: true } : item
          )
        );

        setUnreadCount((prev) => Math.max(0, prev - 1));
      }

      if (notification.type === "friend_request") {
        setSelectedNotification(notification);
      }
    } catch (error) {
      console.error("Failed to mark notification as seen:", error);
    }
  };

  const removeSelectedNotification = () => {
    setNotifications((prev) =>
      prev.filter(
        (notification) => notification._id !== selectedNotification._id
      )
    );
    setSelectedNotification(null);
  };

  const handleAcceptFriendRequest = async () => {
    try {
      const friendshipId = selectedNotification?.data?.friendshipId;

      if (!friendshipId) {
        toast.error("Friend request not found");
        return;
      }

      await api.put(`/auth/accept-request/${friendshipId}`);
      toast.success("Friend request accepted");
      removeSelectedNotification();
      fetchFriends();
    } catch (error) {
      console.error("Accept friend request error:", error);
      toast.error(
        error.response?.data?.message || "Failed to accept friend request"
      );
    }
  };

  const handleRejectFriendRequest = async () => {
    try {
      const friendshipId = selectedNotification?.data?.friendshipId;

      if (!friendshipId) {
        toast.error("Friend request not found");
        return;
      }

      await api.delete(`/auth/reject-request/${friendshipId}`);
      toast.success("Friend request rejected");
      removeSelectedNotification();
    } catch (error) {
      console.error("Reject friend request error:", error);
      toast.error(
        error.response?.data?.message || "Failed to reject friend request"
      );
    }
  };

//group join/leave
  useEffect(() => {
  const socket = socketRef.current;

  if (!socket || !selectedChat?.isGroup) {
    return;
  }

  const groupId = selectedChat._id;

  socket.emit(
    "join_group",
    groupId
  );

  console.log(
    `Joining group:${groupId}`
  );

  return () => {
    socket.emit(
      "leave_group",
      groupId
    );

    console.log(
      `Leaving group:${groupId}`
    );
  };
}, [
  selectedChat?._id,
  selectedChat?.isGroup,
]);

  //socket connection
 useEffect(() => {
  if (!user?._id) return;

  const socket = io("http://localhost:3000", {
    withCredentials: true,
  });

  socketRef.current = socket;

  socket.on("connect", () => {
    console.log("Socket connected:", socket.id);

    socket.emit("register", user._id);
  });

  socket.on("friend_request", (notification) => {
    setNotifications((prev) => [
      notification,
      ...prev,
    ]);

    setUnreadCount((prev) => prev + 1);
  });

  socket.on("new_message", (newMessage) => {
    const currentChat = selectedChatRef.current;

    const senderId =
      newMessage.sender?._id?.toString();

    if (
      currentChat &&
      !currentChat.isGroup &&
      currentChat._id?.toString() === senderId
    ) {
      setMessages((prev) => [
        ...prev,
        newMessage,
      ]);
    }

    const lastMessage = getLastMessageLabel(
      newMessage.message,
      newMessage.messageType
    );

    setChats((prevChats) => {
      const existingChat = prevChats.find(
        (chat) =>
          chat.user?._id?.toString() === senderId
      );

      if (!existingChat) {
        return prevChats;
      }

      return [
        {
          ...existingChat,
          lastMessage,
          lastMessageAt: newMessage.createdAt,
          lastMessageType:
            newMessage.messageType,
        },

        ...prevChats.filter(
          (chat) =>
            chat.user?._id?.toString() !== senderId
        ),
      ];
    });
  });

  socket.on(
    "new_group_message",
    (newMessage) => {
      const currentChat =
        selectedChatRef.current;

      const groupId =
        newMessage.group?._id?.toString() ||
        newMessage.group?.toString();

      if (
        currentChat?.isGroup &&
        currentChat._id?.toString() === groupId
      ) {
        setMessages((prev) => [
          ...prev,
          newMessage,
        ]);
      }

      const lastMessage = getLastMessageLabel(
        newMessage.message,
        newMessage.messageType
      );

      setGroups((prevGroups) => {
        const existingGroup = prevGroups.find(
          (group) =>
            group._id?.toString() === groupId
        );

        if (!existingGroup) {
          return prevGroups;
        }

        return [
          {
            ...existingGroup,
            lastMessage,
            lastMessageAt: newMessage.createdAt,
            lastMessageType:
              newMessage.messageType,
          },

          ...prevGroups.filter(
            (group) =>
              group._id?.toString() !== groupId
          ),
        ];
      });
    }
  );

  socket.on(
    "user_typing",
    ({ senderId }) => {
      setTypingUsers((prev) => ({
        ...prev,
        [senderId]: true,
      }));
    }
  );

  socket.on(
    "user_stop_typing",
    ({ senderId }) => {
      setTypingUsers((prev) => ({
        ...prev,
        [senderId]: false,
      }));
    }
  );

  socket.on(
    "group_user_typing",
    ({ groupId, senderId }) => {
      const currentChat =
        selectedChatRef.current;

      if (
        currentChat?.isGroup &&
        currentChat._id?.toString() ===
          groupId?.toString()
      ) {
        setTypingUsers((prev) => ({
          ...prev,
          [senderId]: true,
        }));
      }
    }
  );

  socket.on(
    "group_user_stop_typing",
    ({ groupId, senderId }) => {
      const currentChat =
        selectedChatRef.current;

      if (
        currentChat?.isGroup &&
        currentChat._id?.toString() ===
          groupId?.toString()
      ) {
        setTypingUsers((prev) => ({
          ...prev,
          [senderId]: false,
        }));
      }
    }
  );

  socket.on(
    "get_online_users",
    (users) => {
      setOnlineUsers(users);
    }
  );

  socket.on("disconnect", () => {
    console.log("Socket disconnected");
  });

  return () => {
    socket.disconnect();
    socketRef.current = null;
  };
}, [user?._id]);

 const handleTyping = (value) => {
  if (
    !selectedChat?._id ||
    !user?._id ||
    !socketRef.current
  ) {
    return;
  }

  const socket = socketRef.current;

  clearTimeout(
    typingTimeoutRef.current
  );

  if (selectedChat.isGroup) {
    if (value.trim()) {
      socket.emit(
        "group_typing",
        {
          groupId: selectedChat._id,
          senderId: user._id,
        }
      );

      typingTimeoutRef.current =
        setTimeout(() => {
          socket.emit(
            "group_stop_typing",
            {
              groupId: selectedChat._id,
              senderId: user._id,
            }
          );
        }, 1000);
    } else {
      socket.emit(
        "group_stop_typing",
        {
          groupId: selectedChat._id,
          senderId: user._id,
        }
      );
    }

    return;
  }

  if (value.trim()) {
    socket.emit(
      "typing",
      {
        senderId: user._id,
        receiverId: selectedChat._id,
      }
    );

    typingTimeoutRef.current =
      setTimeout(() => {
        socket.emit(
          "stop_typing",
          {
            senderId: user._id,
            receiverId: selectedChat._id,
          }
        );
      }, 1000);
  } else {
    socket.emit(
      "stop_typing",
      {
        senderId: user._id,
        receiverId: selectedChat._id,
      }
    );
  }
};

  // Fetch chats and messages
  const getChats = async () => {
    try {
      const { data } = await api.get("/auth/message/chats");

      if (data.success) {
        setChats(data.chats);
      }
    } catch (error) {
      console.error("Failed to get chats:", error);
    }
  };

  useEffect(() => {
  if (user?._id) {
    getChats();
    getGroups();
  }
}, [user?._id]);

  const getMessages = async (chat) => {
  try {
    if (!chat?._id) {
      setMessages([]);
      return;
    }

    let endpoint;

    if (chat.isGroup) {
      endpoint = `/auth/message/group/${chat._id}`;
    } else {
      endpoint = `/auth/message/${chat._id}`;
    }

    const { data } = await api.get(endpoint);

    if (data.success) {
      setMessages(
        data.messages || []
      );
    }
  } catch (error) {
    console.error(
      "Failed to fetch messages:",
      error
    );

    toast.error(
      error.response?.data?.message ||
        "Failed to load messages"
    );

    setMessages([]);
  }
};
useEffect(() => {
  if (!selectedChat?._id) {
    setMessages([]);
    return;
  }

  getMessages(selectedChat);
}, [selectedChat?._id]);

const handleSendMessage = async ({
  text,
  file,
}) => {
  if (!selectedChat?._id) {
    toast.error(
      "Please select a chat first"
    );

    return false;
  }

  try {
    let messageType = "text";
    let media = null;

    if (file) {
      const { data } = await api.post(
        "/auth/message/upload-url",
        {
          fileName: file.name,
          fileType: file.type,
        }
      );

      if (!data.success) {
        toast.error(
          data.message ||
            "Failed to get upload URL"
        );

        return false;
      }

      const {
        uploadUrl,
        key,
      } = data.data;

      const uploadResponse =
        await fetch(uploadUrl, {
          method: "PUT",
          headers: {
            "Content-Type": file.type,
          },
          body: file,
        });

      if (!uploadResponse.ok) {
        throw new Error(
          "Failed to upload file"
        );
      }

      messageType =
        file.type.startsWith("image/")
          ? "image"
          : "file";

      media = {
        key,
        fileName: file.name,
        fileType: file.type,
        fileSize: file.size,
      };
    }

    let endpoint;
    let payload;

    if (selectedChat.isGroup) {
      endpoint =
        "/auth/message/group/send";

      payload = {
        groupId: selectedChat._id,
        message: text,
        messageType,
        media,
      };
    } else {
      endpoint =
        "/auth/message/sent";

      payload = {
        receiverId: selectedChat._id,
        message: text,
        messageType,
        media,
      };
    }

    const { data } = await api.post(
      endpoint,
      payload
    );

    if (!data.success) {
      toast.error(
        data.message ||
          "Failed to send message"
      );

      return false;
    }

    const newMessage = data.data;

    if (!selectedChat.isGroup) {
      setMessages((prev) => [
        ...prev,
        newMessage,
      ]);
    }

    const lastMessage =
      getLastMessageLabel(
        text,
        messageType
      );

    if (selectedChat.isGroup) {
      const groupId =
        selectedChat._id.toString();

      setGroups((prevGroups) => {
        const existingGroup =
          prevGroups.find(
            (group) =>
              group._id?.toString() ===
              groupId
          );

        if (!existingGroup) {
          return prevGroups;
        }

        return [
          {
            ...existingGroup,
            lastMessage,
            lastMessageAt:
              newMessage.createdAt,
            lastMessageType:
              messageType,
          },

          ...prevGroups.filter(
            (group) =>
              group._id?.toString() !==
              groupId
          ),
        ];
      });
    } else {
      const receiverId =
        selectedChat._id.toString();

      setChats((prevChats) => {
        const existingChat =
          prevChats.find(
            (chat) =>
              chat.user?._id?.toString() ===
              receiverId
          );

        if (existingChat) {
          return [
            {
              ...existingChat,
              lastMessage,
              lastMessageAt:
                newMessage.createdAt,
              lastMessageType:
                messageType,
            },

            ...prevChats.filter(
              (chat) =>
                chat.user?._id?.toString() !==
                receiverId
            ),
          ];
        }

        return [
          {
            user: selectedChat,
            lastMessage,
            lastMessageAt:
              newMessage.createdAt,
            lastMessageType:
              messageType,
          },
          ...prevChats,
        ];
      });
    }

    return true;
  } catch (error) {
    console.error(
      "Send message error:",
      error
    );

    toast.error(
      error.response?.data?.message ||
        error.message ||
        "Failed to send message"
    );

    return false;
  }
};
  const isOnline = onlineUsers.includes(selectedChat?._id?.toString());
  const isTyping = !!typingUsers[selectedChat?._id];

  return (
    <div className="flex flex-col h-screen bg-slate-50 overflow-hidden font-sans">
      {/* Top Header */}
      <header className="flex items-center justify-between px-4 lg:px-6 h-16 bg-white border-b border-slate-200 z-30 shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 focus:outline-none"
            aria-label="Toggle Sidebar"
          >
            {sidebarOpen ? (
              <X className="w-6 h-6" />
            ) : (
              <Menu className="w-6 h-6" />
            )}
          </button>

          <div className="flex items-center gap-2">
            <img src={Logo} alt="logo" className="md:h-12 h-8 cursor-pointer" />
          </div>
        </div>

        {/* Search Bar */}
        <div className="hidden md:flex relative w-96">
          <Search className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />

          <input
            type="text"
            placeholder="Search users..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-100 text-slate-800 text-sm rounded-xl pl-9 pr-4 py-2 border border-transparent focus:bg-white focus:border-teal-500 focus:outline-none"
          />

          {searchOpen && (
            <div className="absolute top-12 left-0 w-full bg-white rounded-xl shadow-xl border border-gray-200 z-50 max-h-80 overflow-y-auto no-scrollbar">
              {searchLoading ? (
                <div className="p-4 text-center text-gray-500">
                  Searching...
                </div>
              ) : searchResults.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 px-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100">
                    <SearchX className="h-7 w-7 text-slate-400" />
                  </div>

                  <h3 className="mt-4 text-sm font-semibold text-slate-700">
                    No users found
                  </h3>

                  <p className="mt-1 text-center text-xs text-slate-500">
                    Try searching with a different name or username.
                  </p>
                </div>
              ) : (
                searchResults.map((u) => {
                  const isFriend = u.friendshipStatus === "friends";

                  return (
                    <div
                      key={u._id}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleSearchRowClick(u)}
                      title={isFriend ? "Open chat" : "Not friends yet"}
                      className={`w-full flex items-center gap-3 p-3 transition ${
                        isFriend
                          ? "hover:bg-gray-100 cursor-pointer"
                          : "cursor-default"
                      }`}
                    >
                      <Avatar user={u} />

                      <div className="flex items-center w-full">
                        <div className="text-left min-w-0">
                          <p className="font-medium text-gray-800 truncate">
                            {u.fullName}
                          </p>

                          <p className="text-[12px] text-gray-500 truncate">
                            @{u.username}
                          </p>
                        </div>

                        <button
                          onClick={(e) => handleSearchActionClick(e, u)}
                          disabled={
                            u.friendshipStatus === "pending_received" ||
                            u.friendshipStatus === "friends"
                          }
                          className={`ml-auto px-3 py-1.5 text-sm font-medium ${
                            STATUS_STYLE[u.friendshipStatus] || DEFAULT_STYLE
                          }`}
                        >
                          {STATUS_LABEL[u.friendshipStatus] || "Add Friend"}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Notification & Profile Actions */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setNotificationOpen((prev) => !prev)}
            className="relative p-2 text-slate-600 hover:bg-slate-100 rounded-full transition-colors cursor-pointer"
          >
            <Bell className="w-5 h-5" />

            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center ring-2 ring-white">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          <button
            onClick={() => navigate("/profile")}
            className="flex items-center gap-2 pl-2 border-l border-slate-200 cursor-pointer"
          >
            <div className="w-9 h-9 bg-blue-100 text-teal-600 rounded-full flex items-center justify-center font-semibold text-sm overflow-hidden ">
              {user?.profileImageUrl ? (
                <img
                  src={user.profileImageUrl}
                  alt={user.fullName}
                  className="w-full h-full object-cover"
                />
              ) : (
                getInitials(user?.fullName)
              )}
            </div>

            <span className="hidden sm:inline font-medium text-sm text-slate-700">
              {user ? user.fullName : "................."}
            </span>
          </button>
        </div>
      </header>

    
      {notificationOpen && (
        <div
          onClick={() => setNotificationOpen(false)}
          className="fixed inset-0 z-50 bg-black/30"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="fixed right-4 top-16 w-70 md:w-85 h-fit min-h-85 origin-top-right animate-in fade-in zoom-in-95 slide-in-from-top-2 duration-150 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xl ring-1 ring-black/5"
          >
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="rounded-full bg-blue-50 p-2">
                  <Bell className="h-5 w-5 text-teal-600" />
                </div>

                <div>
                  <h2 className="text-[15px] font-semibold text-gray-900">
                    Notifications
                  </h2>

                  <p className="text-xs text-gray-500">
                    Stay updated with your activity
                  </p>
                </div>
              </div>

              <button
                onClick={() => setNotificationOpen(false)}
                className="rounded-full p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 cursor-pointer"
              >
                <X size={18} strokeWidth={2.5} />
              </button>
            </div>

            <div className="max-h-96 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-8 py-14">
                  <div className="rounded-full bg-gray-50 p-5 ring-1 ring-gray-100">
                    <BellOff
                      className="h-8 w-8 text-gray-300"
                      strokeWidth={1.5}
                    />
                  </div>

                  <h3 className="mt-5 text-base font-medium text-gray-800">
                    No notifications yet
                  </h3>

                  <p className="mt-1.5 text-center text-[13px] leading-relaxed text-gray-400">
                    You're all caught up!
                    <br />
                    New activity will show up here.
                  </p>
                </div>
              ) : (
                notifications.map((notification) => (
                  <button
                    key={notification._id}
                    onClick={() => handleNotificationClick(notification)}
                    className={`w-full flex items-center gap-3 px-5 py-4 text-left border-b border-gray-100 transition cursor-pointer ${
                      notification.seen
                        ? "bg-white hover:bg-gray-50"
                        : "bg-blue-50 hover:bg-blue-100"
                    }`}
                  >
                    <Avatar user={notification.sender} />

                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-800">
                        <span className="font-semibold">
                          {notification.sender?.fullName}
                        </span>

                        {notification.type === "friend_request" &&
                          " sent you a friend request."}

                        {notification.type === "friend_accept" &&
                          " accepted your friend request."}

                        {notification.type === "message" &&
                          ` ${notification.message}`}
                      </p>

                      <p className="text-xs text-gray-400 mt-1">
                        {new Date(notification.createdAt).toLocaleString()}
                      </p>
                    </div>

                    {!notification.seen && (
                      <span className="w-2.5 h-2.5 bg-teal-500 rounded-full shrink-0" />
                    )}
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

     
      {selectedNotification && (
        <div
          onClick={() => setSelectedNotification(null)}
          className="fixed inset-0 z-60 bg-black/50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative bg-white w-full max-w-md rounded-2xl border border-[#E5E7EB] shadow-2xl p-6 md:p-8"
          >
            <button
              type="button"
              onClick={() => setSelectedNotification(null)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F5F6F8] hover:text-[#12151C] transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" strokeWidth={2.5} />
            </button>

            <div className="flex flex-col items-center text-center pt-2">
              <div className="scale-150">
                <Avatar user={selectedNotification.sender} />
              </div>

              <h2 className="mt-4 heading text-xl font-bold text-[#12151C]">
                {selectedNotification.sender?.fullName}
              </h2>

              <p className="mt-1 text-sm heading text-[#6B7280]">
                @{selectedNotification.sender?.username}
              </p>
            </div>

            <div className="mt-6 rounded-2xl bg-[#F8FAFC] border border-[#E5E7EB] p-4">
              <h3 className="text-sm font-semibold text-[#12151C] mb-2">
                Friend Request
              </h3>

              <p className="text-sm  text-[#6B7280] leading-relaxed">
                {selectedNotification.message}
              </p>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                type="button"
                onClick={handleRejectFriendRequest}
                className="flex-1 px-5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm font-medium text-[#6B7280] hover:bg-[#F5F6F8] hover:text-[#12151C] transition-colors cursor-pointer"
              >
                Reject
              </button>

              <button
                type="button"
                onClick={handleAcceptFriendRequest}
                className="flex-1 px-5 py-2.5 rounded-xl bg-teal-600 text-sm font-medium text-white hover:bg-teal-700 transition-colors cursor-pointer"
              >
                Accept
              </button>
            </div>
          </div>
        </div>
      )}

    
      <div className="flex flex-1 overflow-hidden relative">
        <Sidebar
          sidebarOpen={sidebarOpen}
          onCloseSidebar={() => setSidebarOpen(false)}
          chats={chats}
          groups={groups}
          selectedChat={selectedChat}
          onSelectChat={(chatUser) => setSelectedChat(chatUser)}
          onCreateGroup={handleCreateGroup}
          friends={friends}
          friendsLoading={friendsLoading}
        />

        <div className="flex-1 flex flex-col min-w-0 bg-white">
        <MessageBox
  currentUserId={user?._id}
  selectedChat={selectedChat}
  messages={messages}
  onSend={handleSendMessage}
  onClose={() => setSelectedChat(null)}
  isOnline={isOnline}
  isTyping={isTyping}
  onTyping={handleTyping}
/>
        </div>
      </div>
    </div>
  );
};

export default Home;