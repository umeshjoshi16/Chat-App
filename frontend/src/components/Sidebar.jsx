import { useState } from "react";
import { MessageSquare, Plus, Search, SearchX, X, Users, Check } from "lucide-react";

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
  const [imageLoaded, setImageLoaded] = useState(false);
  const members = group?.members || [];
  const avatarMembers = members.slice(0, 2);


  if (group?.groupImageUrl) {
    return (
      <div className="relative w-10 h-10 rounded-full overflow-hidden bg-slate-100 shrink-0">
        {!imageLoaded && (
          <div className="absolute inset-0 bg-slate-200 animate-pulse" />
        )}

        <img
          src={group.groupImageUrl}
          alt={group.name}
          loading="lazy"
          onLoad={() => setImageLoaded(true)}
          onError={() => setImageLoaded(false)}
          className={`w-full h-full object-cover transition-opacity duration-200 ${
            imageLoaded ? "opacity-100" : "opacity-0"
          }`}
        />
      </div>
    );
  }


  return (
    <div className="relative w-10 h-10 shrink-0 rounded-full">
      {avatarMembers[0] && (
        <div className="absolute left-0 top-0 rounded-full">
          <div className="scale-[0.72] origin-top-left">
            <Avatar user={avatarMembers[0]} />
          </div>
        </div>
      )}

      {avatarMembers[1] && (
        <div className="absolute right-0 bottom-0 rounded-full">
          <div className="scale-[0.72] origin-bottom-right">
            <Avatar user={avatarMembers[1]} />
          </div>
        </div>
      )}
    </div>
  );
};

const formatChatTime = (dateValue) => {
  const date = new Date(dateValue);

  if (date.toDateString() === new Date().toDateString()) {
    return date.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return date.toLocaleDateString([], { month: "short", day: "numeric" });
};

const Sidebar = ({
  sidebarOpen,
  onCloseSidebar,
  chats,
  groups = [],
  selectedChat,
  onSelectChat,
  onCreateGroup,
  friends = [],
  friendsLoading = false,
}) => {
  const [chatSearch, setChatSearch] = useState("");
  

  const [newChatOpen, setNewChatOpen] = useState(false);
  const [friendSearch, setFriendSearch] = useState("");


  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [memberSearch, setMemberSearch] = useState("");
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);


  const filteredChats = chats.filter((chat) => {
    const value = chatSearch.trim().toLowerCase();
    if (!value) return true;
    return (
      chat.user?.fullName?.toLowerCase().includes(value) ||
      chat.user?.username?.toLowerCase().includes(value)
    );
  });

  
  const filteredFriendsForChat = friends.filter((friend) => {
    const value = friendSearch.trim().toLowerCase();
    if (!value) return true;
    return (
      friend.fullName?.toLowerCase().includes(value) ||
      friend.username?.toLowerCase().includes(value)
    );
  });

 
  const filteredFriendsForGroup = friends.filter((friend) => {
    const value = memberSearch.trim().toLowerCase();
    if (!value) return true;
    return (
      friend.fullName?.toLowerCase().includes(value) ||
      friend.username?.toLowerCase().includes(value)
    );
  });

  const toggleMemberSelection = (userId) => {
    setSelectedMembers((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  const handleGroupSubmit = async (e) => {
    e.preventDefault();
    if (!groupName.trim() || selectedMembers.length === 0) return;

    try {
      setIsSubmitting(true);
      if (onCreateGroup) {
        await onCreateGroup({
          name: groupName.trim(),
          members: selectedMembers,
        });
      }
      
      setGroupName("");
      setSelectedMembers([]);
      setMemberSearch("");
      setCreateGroupOpen(false);
    } catch (error) {
      console.error("Failed to create group:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {sidebarOpen && (
        <div
          onClick={onCloseSidebar}
          className="fixed inset-0 bg-black/50 z-20 lg:hidden"
        />
      )}

      <aside
        className={`absolute lg:relative z-20 inset-y-0 left-0 w-80 bg-white border-r border-slate-200 flex flex-col transition-transform duration-300 ease-in-out ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
    
        <div className="p-4 border-b border-slate-100">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search Chats..."
              value={chatSearch}
              onChange={(e) => setChatSearch(e.target.value)}
              className="w-full bg-slate-100 text-slate-800 text-sm rounded-xl pl-9 pr-4 py-2.5 border border-transparent focus:bg-white focus:border-teal-600 focus:outline-none transition-all"
            />
            {chatSearch.trim() && (
              <button
                type="button"
                onClick={() => setChatSearch("")}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X size={18} strokeWidth={3} />
              </button>
            )}
          </div>
        </div>

        {/* Chat List */}
        <div className="flex-1 overflow-y-auto px-3 py-2">
          {chats.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center px-6 text-center">
              <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
                <MessageSquare className="w-7 h-7 text-slate-400" />
              </div>
              <h3 className="text-sm font-semibold text-slate-700">
                No conversations yet
              </h3>
              <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
                Start a new conversation with one of your friends.
              </p>
              <button
                type="button"
                onClick={() => setNewChatOpen(true)}
                className="mt-4 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium rounded-lg transition-colors cursor-pointer"
              >
                Start New Chat
              </button>
            </div>
          ) : filteredChats.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center px-6 text-center">
              <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center mb-4">
                <SearchX className="w-6 h-6 text-slate-400" />
              </div>
              <h3 className="text-sm font-semibold text-slate-700">
                No chats found
              </h3>
              <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
                No conversation matches{" "}
                <span className="font-medium text-slate-700">
                  "{chatSearch}"
                </span>
              </p>
              <button
                type="button"
                onClick={() => setChatSearch("")}
                className="mt-4 text-sm font-medium text-teal-600 hover:text-teal-700 cursor-pointer"
              >
                Clear search
              </button>
            </div>
          ) : (
            <div className="space-y-1">
              {filteredChats.map((chat) => {
                const isSearching = chatSearch.trim().length > 0;
                const isSelected =
                  selectedChat?._id?.toString() === chat.user?._id?.toString();

                return (
                  <button
                    key={chat.user._id}
                    type="button"
                    onClick={() => onSelectChat(chat.user)}
                    className={`w-full flex items-center gap-3 p-2 rounded-xl text-left transition-all border cursor-pointer ${
                      isSelected
                        ? "bg-teal-50 border-teal-200"
                        : isSearching
                        ? "bg-white border-slate-200 hover:border-teal-200 hover:bg-teal-50/40"
                        : "border-transparent hover:bg-slate-50"
                    }`}
                  >
                    <Avatar user={chat.user} />
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-baseline gap-2">
                        <h3
                          className={`text-sm font-semibold truncate ${
                            isSelected ? "text-teal-700" : "text-slate-800"
                          }`}
                        >
                          {chat.user.fullName}
                        </h3>
                        {chat.lastMessageAt && (
                          <span className="text-[10px] text-slate-400 shrink-0">
                            {formatChatTime(chat.lastMessageAt)}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 truncate">
                        @{chat.user.username}
                      </p>
                      <p
                        className={`text-xs truncate mt-0.5 ${
                          isSelected ? "text-teal-600" : "text-slate-500"
                        }`}
                      >
                        {chat.lastMessage || "No messages yet"}
                      </p>
                    </div>
                    {isSelected && (
                      <div className="w-1 h-8 bg-teal-600 rounded-full shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

       
        {groups.length > 0 && (
          <div className="border-t border-slate-100 px-3 py-3">
            <div className="flex items-center justify-between px-1 mb-2">
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Groups
              </h3>

              <span className="text-[10px] font-medium text-slate-400">
                {groups.length}
              </span>
            </div>

            {/* group chats*/}
            <div className="max-h-30 overflow-y-auto space-y-1 pr-1">
              {groups.map((group) => {
                const isSelected =
                  selectedChat?.isGroup &&
                  selectedChat?._id?.toString() === group._id?.toString();

                return (
                  <button
                    key={group._id}
                    type="button"
                    onClick={() =>
                      onSelectChat({
                        ...group,
                        isGroup: true,
                      })
                    }
                    className={`w-full flex items-center gap-3 p-2 rounded-xl text-left transition-all border cursor-pointer ${
                      isSelected
                        ? "bg-teal-50 border-teal-200"
                        : "border-transparent hover:bg-slate-50"
                    }`}
                  >
                    <GroupAvatar group={group} />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h3
                          className={`text-sm font-semibold truncate ${
                            isSelected
                              ? "text-teal-700"
                              : "text-slate-800"
                          }`}
                        >
                          {group.name}
                        </h3>
                      </div>

                      <p
                        className={`text-[11px] truncate mt-0.5 ${
                          isSelected
                            ? "text-teal-600"
                            : "text-slate-400"
                        }`}
                      >
                        {group.members?.length || 0} members
                      </p>
                    </div>

                    {isSelected && (
                      <div className="w-1 h-8 bg-teal-600 rounded-full shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Buttons */}
        <div className="p-4 border-t border-slate-100 space-y-2">
          <button
            type="button"
            onClick={() => setNewChatOpen(true)}
            className="w-full bg-teal-600 hover:bg-teal-700 text-white font-medium text-sm py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 shadow-sm transition-all active:scale-[0.98] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Chat</span>
          </button>

          <button
            type="button"
            onClick={() => setCreateGroupOpen(true)}
            className="w-full bg-white hover:bg-slate-50 text-slate-700 font-medium text-sm py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 border border-slate-200 transition-all active:scale-[0.98] cursor-pointer"
          >
            <Users className="w-4 h-4" />
            <span>Create Group</span>
          </button>
        </div>
      </aside>

      {/*new chat */}
      {newChatOpen && (
        <div
          onClick={() => setNewChatOpen(false)}
          className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg min-h-[85vh] max-h-[85vh] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">New Chat</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Choose a friend to start chatting
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNewChatOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 border-b border-slate-100">
              <div className="relative">
                <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={friendSearch}
                  onChange={(e) => setFriendSearch(e.target.value)}
                  placeholder="Search friends..."
                  className="w-full bg-slate-100 text-slate-800 text-sm rounded-xl pl-9 pr-4 py-2.5 border border-transparent focus:bg-white focus:border-teal-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2">
              {friendsLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="w-5 h-5 border-2 border-slate-200 border-t-teal-600 rounded-full animate-spin" />
                </div>
              ) : filteredFriendsForChat.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
                  <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center">
                    <Users className="w-7 h-7 text-slate-400" />
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-slate-700">
                    {friends.length === 0 ? "No friends yet" : "No friends found"}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 max-w-xs">
                    {friends.length === 0
                      ? "Add some friends to start a conversation."
                      : "Try searching with a different name or username."}
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  {filteredFriendsForChat.map((friend) => (
                    <button
                      key={friend._id}
                      type="button"
                      onClick={() => {
                        onSelectChat(friend);
                        setNewChatOpen(false);
                        setFriendSearch("");
                      }}
                      className="w-full flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer text-left"
                    >
                      <Avatar user={friend} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {friend.fullName}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          @{friend.username}
                        </p>
                      </div>
                      <MessageSquare className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* create group */}
      {createGroupOpen && (
        <div
          onClick={() => setCreateGroupOpen(false)}
          className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg min-h-[85vh] max-h-[85vh] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Create New Group</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Name your group and pick members ({selectedMembers.length} selected)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreateGroupOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleGroupSubmit} className="flex-1 flex flex-col overflow-hidden">
              
              <div className="p-4 border-b border-slate-100 bg-slate-50/50 space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  Group Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Weekend Trip, Project Team"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  required
                  className="w-full bg-white text-slate-800 text-sm rounded-xl px-4 py-2.5 border border-slate-200 focus:border-teal-500 focus:outline-none"
                />
              </div>

              {/* Member Search Section */}
              <div className="p-4 border-b border-slate-100">
                <div className="relative">
                  <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={memberSearch}
                    onChange={(e) => setMemberSearch(e.target.value)}
                    placeholder="Search friends to add..."
                    className="w-full bg-slate-100 text-slate-800 text-sm rounded-xl pl-9 pr-4 py-2.5 border border-transparent focus:bg-white focus:border-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Friends Multi-Select Checklist */}
              <div className="flex-1 overflow-y-auto p-2">
                {friendsLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="w-5 h-5 border-2 border-slate-200 border-t-teal-600 rounded-full animate-spin" />
                  </div>
                ) : filteredFriendsForGroup.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
                    <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center">
                      <Users className="w-7 h-7 text-slate-400" />
                    </div>
                    <h3 className="mt-4 text-sm font-semibold text-slate-700">
                      {friends.length === 0 ? "No friends yet" : "No friends found"}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500 max-w-xs">
                      {friends.length === 0
                        ? "Add some friends first to create a group."
                        : "Try searching with a different name or username."}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1">
                    {filteredFriendsForGroup.map((friend) => {
                      const isSelected = selectedMembers.includes(friend._id);
                      return (
                        <div
                          key={friend._id}
                          onClick={() => toggleMemberSelection(friend._id)}
                          className={`w-full flex items-center justify-between px-3 py-3 rounded-xl transition-colors cursor-pointer ${
                            isSelected ? "bg-teal-50 border border-teal-200" : "hover:bg-slate-50 border border-transparent"
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <Avatar user={friend} />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-900 truncate">
                                {friend.fullName}
                              </p>
                              <p className="text-xs text-slate-500 truncate">
                                @{friend.username}
                              </p>
                            </div>
                          </div>

                          <div
                            className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors ${
                              isSelected
                                ? "bg-teal-600 border-teal-600 text-white"
                                : "border-slate-300 bg-white"
                            }`}
                          >
                            {isSelected && <Check size={14} strokeWidth={3} />}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              
              <div className="p-4 border-t border-slate-200 bg-white flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setCreateGroupOpen(false)}
                  className="px-4 py-2.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!groupName.trim() || selectedMembers.length === 0 || isSubmitting}
                  className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-medium rounded-xl transition-all shadow-sm cursor-pointer flex items-center gap-2"
                >
                  {isSubmitting ? "Creating..." : "Create Group"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default Sidebar;