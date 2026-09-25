import { useState, useEffect, useRef } from "react";
import { Image, Loader2, MessageSquare, Paperclip, Send, X } from "lucide-react";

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

const MessageBox = ({
  currentUserId,
  selectedChat,
  messages,
  isOnline,
  isTyping,
  onClose,
  onSend,
  onTyping,
}) => {
  const [chatImagePreview, setChatImagePreview] = useState(null);
  const [messageInput, setMessageInput] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);
  const isInitialLoad = useRef(true);

  useEffect(() => {
    isInitialLoad.current = true;
  }, [selectedChat?._id]);

  useEffect(() => {
    if (isInitialLoad.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: "auto" });
      isInitialLoad.current = false;
    } else {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  const handleCancelAttachment = () => {
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });

    setSelectedFile(null);
  };

  useEffect(() => {
    setMessageInput("");
    handleCancelAttachment();
  }, [selectedChat?._id]);

  if (!selectedChat) {
    return (
      <main className="flex-1 flex flex-col bg-white overflow-hidden">
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-slate-50/50">
          <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
            <MessageSquare className="w-7 h-7 text-slate-400" />
          </div>

          <h3 className="text-xl font-bold text-gray-400 mb-1">Welcome</h3>

          <p className="text-sm text-slate-500 max-w-md">
            Select a conversation from the sidebar to start chatting or create
            a new chat.
          </p>
        </div>
      </main>
    );
  }

  const isGroup = !!selectedChat.isGroup;
  const memberCount = selectedChat.members?.length || 0;
  const chatName = isGroup ? selectedChat.name : selectedChat.fullName;

  const handleFileChange = (e) => {
    const file = e.target.files[0];

    if (!file) return;

    if (previewUrl) URL.revokeObjectURL(previewUrl);

    setSelectedFile(file);
    setPreviewUrl(
      file.type.startsWith("image/") ? URL.createObjectURL(file) : null
    );

    e.target.value = "";
  };

  const handleChange = (e) => {
    const value = e.target.value;

    setMessageInput(value);
    onTyping?.(value);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const text = messageInput.trim();

    if (!text && !selectedFile) return;

    setSending(true);

    const success = await onSend({ text, file: selectedFile });

    setSending(false);

    if (success) {
      setMessageInput("");
      handleCancelAttachment();
    }
  };

  return (
    <main className="flex-1 flex flex-col bg-white overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-white shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          {isGroup ? (
            <GroupAvatar group={selectedChat} />
          ) : (
            <div className="relative">
              <Avatar user={selectedChat} />
              <span
                className={`absolute bottom-0 right-0 w-3 h-3 border-2 border-white rounded-full ${
                  isOnline ? "bg-emerald-500" : "bg-slate-300"
                }`}
              />
            </div>
          )}

          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-slate-900 truncate">
              {chatName}
            </h2>

            <p className="text-xs text-slate-500 truncate">
              {isGroup
                ? `${memberCount} ${memberCount === 1 ? "member" : "members"}`
                : `@${selectedChat.username}`}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onClose?.()}
          className="p-2 rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
          aria-label="Close chat"
        >
          <X size={18} strokeWidth={3} />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center">
            {isGroup ? (
              <GroupAvatar group={selectedChat} />
            ) : (
              <Avatar user={selectedChat} />
            )}

            <h3 className="mt-4 text-sm font-semibold text-slate-700">
              No messages
            </h3>

            <p className="mt-1 text-xs text-slate-500 max-w-xs">
              {isGroup
                ? `Start a conversation in ${chatName}`
                : `Start a conversation with ${chatName}`}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {messages.map((msg) => {
              const isMine =
                msg.sender?._id?.toString() === currentUserId?.toString();

              return (
                <div
                  key={msg._id}
                  className={`flex ${isMine ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[70%] px-4 py-1 text-sm ${
                      isMine
                        ? "bg-teal-600 text-white rounded-t-2xl rounded-bl-2xl rounded-br-0 shadow-sm"
                        : "bg-white text-slate-800 rounded-t-2xl rounded-br-2xl rounded-bl-0 shadow-[0_0_0_1px_rgba(15,23,42,0.06),0_1px_2px_rgba(15,23,42,0.04)]"
                    }`}
                  >
                    {isGroup && !isMine && msg.sender?.fullName && (
                      <p className="text-[11px] font-semibold text-teal-600 pt-1">
                        {msg.sender.fullName}
                      </p>
                    )}

                    {msg.message && (
                      <p className="break-word leading-relaxed">
                        {msg.message}
                      </p>
                    )}

                    {msg.messageType === "image" && msg.media?.url && (
                      <img
                        src={msg.media.url}
                        alt={msg.media.fileName}
                        onClick={() => setChatImagePreview(msg.media.url)}
                        className="max-w-full max-h-80 rounded-lg mt-1 object-contain cursor-pointer"
                      />
                    )}

                    {msg.messageType === "file" && msg.media?.url && (
                      <a
                        href={msg.media.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`flex items-center gap-2 mt-1 p-2 rounded-lg ${
                          isMine
                            ? "bg-teal-700 hover:bg-teal-800 text-white"
                            : "bg-slate-100 hover:bg-slate-200 text-slate-800"
                        }`}
                      >
                        <Paperclip className="w-4 h-4 shrink-0" />
                        <span className="truncate max-w-50">
                          {msg.media.fileName}
                        </span>
                      </a>
                    )}

                    <p
                      className={`text-[10px] mt-1 text-right ${
                        isMine ? "text-teal-100/80" : "text-slate-400"
                      }`}
                    >
                      {new Date(msg.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
              );
            })}

            <div ref={messagesEndRef} />
          </div>
        )}

        {chatImagePreview && (
          <div
            className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
            onClick={() => setChatImagePreview(null)}
          >
            <button
              type="button"
              onClick={() => setChatImagePreview(null)}
              className="absolute top-5 right-5 z-10 p-2.5 rounded-full bg-gray-600 text-white hover:bg-gray-500 transition-colors cursor-pointer"
            >
              <X size={20} strokeWidth={3} />
            </button>

            <img
              src={chatImagePreview}
              alt="Chat preview"
              className="max-w-[95vw] max-h-[90vh] rounded-3xl object-contain"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        )}

        {isTyping && (
          <div className="flex items-center gap-2 px-2 py-2">
            <div className="flex items-center gap-1 bg-white px-3 py-3 rounded-2xl shadow-sm">
              <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" />
              <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:150ms]" />
              <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:300ms]" />
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="p-3 sm:p-4 bg-white border-t border-slate-200 shrink-0"
      >
        {selectedFile && (
          <div className="mb-3 w-80">
            <div className="flex items-center gap-3 p-3 bg-slate-100 rounded-xl border border-slate-200 w-full sm:max-w-md">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Preview"
                  className="w-14 h-14 sm:w-16 sm:h-16 object-cover rounded-lg border border-slate-200 shrink-0"
                />
              ) : (
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0">
                  <Paperclip className="w-6 h-6 text-slate-500" />
                </div>
              )}

              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-800 truncate">
                  {selectedFile.name}
                </p>

                <p className="text-xs text-slate-500 mt-1">
                  {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>

              <button
                type="button"
                onClick={handleCancelAttachment}
                className="shrink-0 p-2 rounded-lg text-slate-500 hover:text-red-500 hover:bg-slate-200 transition-colors cursor-pointer"
              >
                <X size={18} strokeWidth={3} />
              </button>
            </div>
          </div>
        )}

        <div className="flex items-center gap-2 sm:gap-3 w-full">
          <label className="shrink-0 cursor-pointer p-2.5 sm:p-3 rounded-xl hover:bg-slate-100 transition-all">
            <input
              type="file"
              className="hidden"
              onChange={handleFileChange}
              disabled={sending}
            />
            <Paperclip className="w-5 h-5 text-slate-600" />
          </label>

          <label className="shrink-0 cursor-pointer p-2.5 sm:p-3 rounded-xl hover:bg-slate-100 transition-all">
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
              disabled={sending}
            />
            <Image className="w-5 h-5 text-slate-600" />
          </label>

          <input
            type="text"
            value={messageInput}
            onChange={handleChange}
            placeholder={`Message ${chatName}...`}
            disabled={sending}
            className="min-w-0 flex-1 bg-slate-100 text-slate-800 text-sm rounded-xl px-3 sm:px-4 py-3 border border-transparent focus:bg-white focus:border-teal-500 focus:outline-none transition-all disabled:opacity-60"
          />

          <button
            type="submit"
            disabled={sending || (!messageInput.trim() && !selectedFile)}
            className="shrink-0 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white p-3 rounded-xl flex items-center justify-center transition-all shadow-sm cursor-pointer"
          >
            {sending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4 fill-white" />
            )}
          </button>
        </div>
      </form>
    </main>
  );
};

export default MessageBox;