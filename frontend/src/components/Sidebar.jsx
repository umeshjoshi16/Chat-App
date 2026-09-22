import { useState } from "react";
import { MessageSquare, Plus, Search, SearchX, X } from "lucide-react";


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
  selectedChat,
  onSelectChat,
  onNewChat,
}) => {
  const [chatSearch, setChatSearch] = useState("");

  const filteredChats = chats.filter((chat) => {
    const value = chatSearch.trim().toLowerCase();

    if (!value) return true;

    return (
      chat.user?.fullName?.toLowerCase().includes(value) ||
      chat.user?.username?.toLowerCase().includes(value)
    );
  });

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
                onClick={onNewChat}
                className="mt-4 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium rounded-lg transition-colors"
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
                className="mt-4 text-[15px] font-medium text-teal-600 hover:text-teal-700 cursor-pointer"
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

        <div className="p-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onNewChat}
            className="w-full bg-teal-600 hover:bg-teal-700 text-white font-medium text-sm py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 shadow-sm transition-all active:scale-[0.98] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Chat</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;