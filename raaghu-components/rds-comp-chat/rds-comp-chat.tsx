import { useEffect, useState, useRef, useMemo, useCallback, memo, type ChangeEvent, type HTMLAttributes, type Ref } from "react";
import clsx from 'clsx';
import "./rds-comp-chat.scss";
import RdsAvatar from "../../raaghu-elements/rds-avatar/rds-avatar";
import RdsInput from "../../raaghu-elements/rds-input/rds-input";
import RdsButton from "../../raaghu-elements/rds-button/rds-button";
import RdsCompEmojiGenerator from "../rds-comp-emoji-generator/rds-comp-emoji-generator";
import Box from "@mui/material/Box";
import type { SxProps, Theme } from "@mui/material/styles";
import { warnDeprecatedProp } from "../../raaghu-elements/shared/utils/deprecation";
import SendIcon from '@mui/icons-material/SendOutlined';
import EmojiIcon from '@mui/icons-material/SentimentSatisfiedAltOutlined';
import ChatIcon from '@mui/icons-material/ChatBubbleOutlineOutlined';
import FilterIcon from '@mui/icons-material/FilterListOutlined';
import MoreIcon from '@mui/icons-material/MoreVertOutlined';
import ArrowBackIcon from '@mui/icons-material/ArrowBackIosNew';

export interface Comment {
  firstName: string;
  lastName: string;
  comment: string;
  image?: string;
  video?: string;
}

export interface UserData {
  firstName: string;
  lastName: string;
  activeDotButton: boolean;
  status: string;
  size: string;
  /** User accent color. Preferred over `colorVariant`. */
  color?: string;
  /** @deprecated Use `color`. */
  colorVariant?: string;
  time: string;
  profilePic: string;
  messageStatus: string;
  comments: Comment[];
  profileType?: string;
  /** Shows the profile picture. Preferred over `withProfilePic`. */
  showProfilePic?: boolean;
  /** @deprecated Use `showProfilePic`. */
  withProfilePic?: boolean;
  style?: string;
}

export interface RdsCompChatProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  chatScreenEnabled?: boolean;
  /** @deprecated Use `chatScreenEnabled` instead. */
  isChatScreenEnabled?: boolean;
  userData: UserData[];
  /** Controlled comment list for the selected user. When set, sends go through `onCommentsChange`. */
  comments?: Comment[];
  /** Called with the next comment list when `comments` is controlled. */
  onCommentsChange?: (comments: Comment[]) => void;
  onAddComment?: (comment: Comment) => void;
  /** @deprecated Use `onAddComment` instead. */
  handleAddComment?: (comment: Comment) => void;
  currentUserCommentBgColor?: string;
  currentUserCommentTextColor?: string;
  otherUserCommentBgColor?: string;
  otherUserCommentTextColor?: string;
  ref?: Ref<HTMLDivElement>;
  sx?: SxProps<Theme>;
}

interface ChatMessageProps {
  comment: Comment;
  isCurrentUser: boolean;
  currentUserCommentBgColor: string;
  otherUserCommentBgColor: string;
  currentUserCommentTextColor: string;
  otherUserCommentTextColor: string;
}

const ChatMessage = memo(({
  comment,
  isCurrentUser,
  currentUserCommentBgColor,
  otherUserCommentBgColor,
  currentUserCommentTextColor,
  otherUserCommentTextColor
}: ChatMessageProps) => (
  <div className={clsx(
    "comment-box",
    "rds-comp-chat__message",
    isCurrentUser ? "rds-comp-chat__message--current-user" : "rds-comp-chat__message--other-user"
  )}>
    <div className={clsx("rds-comp-chat__message-row", isCurrentUser && "rds-comp-chat__message-row--reverse")}>
      <Box component="div" className="rds-comp-chat__comment-content" sx={{ backgroundColor: isCurrentUser ? currentUserCommentBgColor : otherUserCommentBgColor, color: isCurrentUser ? currentUserCommentTextColor : otherUserCommentTextColor }}>
        <div className="comment-text">
          {comment.comment}
          {comment.image && <img src={comment.image} alt="uploaded" className="rds-comp-chat__comment-image" />}
          {comment.video && (
            <video src={comment.video} controls aria-label="Shared video" className="rds-comp-chat__comment-video">
              <track kind="captions" srcLang="en" label="English captions" />
            </video>
          )}
        </div>
      </Box>
    </div>
  </div>
));
ChatMessage.displayName = "ChatMessage";

const avatarPropsFor = (user?: UserData) => {
  const name = user ? `${user.firstName} ${user.lastName}`.trim() : undefined;
  const showPic = user?.showProfilePic ?? user?.withProfilePic ?? true;
  return {
    name,
    description: user?.status || undefined,
    alt: name || "User avatar",
    src: showPic ? user?.profilePic || undefined : undefined,
    status: user?.activeDotButton ? "online" as const : "offline" as const,
    statusPosition: "bottom" as const,
    displayStyle: "with-name" as const,
  };
};

const RdsCompChat = ({
  chatScreenEnabled: chatScreenEnabledProp,
  isChatScreenEnabled,
  userData,
  comments,
  onCommentsChange,
  onAddComment: onAddCommentProp,
  handleAddComment: handleAddCommentProp,
  currentUserCommentBgColor = "var(--rds-primary-main)",
  currentUserCommentTextColor = "var(--rds-primary-contrast-text, var(--rds-neutral-0))",
  otherUserCommentBgColor = "var(--rds-neutral-300)",
  otherUserCommentTextColor,
  className,
  ref,
  sx,
  ...rest
}: RdsCompChatProps) => {
  const resolvedOtherUserCommentTextColor = otherUserCommentTextColor ?? "var(--rds-text-primary)";
  if (isChatScreenEnabled !== undefined) warnDeprecatedProp('RdsCompChat', 'isChatScreenEnabled', '`chatScreenEnabled`');
  if (handleAddCommentProp !== undefined) warnDeprecatedProp('RdsCompChat', 'handleAddComment', '`onAddComment`');
  const chatScreenEnabled = chatScreenEnabledProp ?? isChatScreenEnabled;
  const onAddComment = onAddCommentProp ?? handleAddCommentProp;

  const opensOnMobile = window.innerWidth <= 600 && userData.length > 0;
  const [state, setState] = useState({
    isMobile: window.innerWidth <= 600,
    isSmallMobile: window.innerWidth <= 320,
    showChatWindow: opensOnMobile,
    commentText: "",
    showEmojiPicker: false,
    selectedIndex: (opensOnMobile ? 0 : null) as number | null,
    commentList: comments ?? userData[0]?.comments ?? [],
    showCamera: false,
    activeTab: "chat" as "chat" | "media",
    currentUser: userData[0]
  });
  const [prevUserData, setPrevUserData] = useState(userData);
  const [prevComments, setPrevComments] = useState(comments);
  if (userData !== prevUserData || comments !== prevComments) {
    setPrevUserData(userData);
    setPrevComments(comments);
    setState((current) => {
      const index = current.selectedIndex ?? 0;
      const nextUser = userData[index] ?? userData[0];
      return {
        ...current,
        currentUser: nextUser,
        commentList: comments ?? nextUser?.comments ?? [],
      };
    });
  }

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const emojiPickerRef = useRef<HTMLDivElement>(null);

  const updateState = useCallback((updates: Partial<typeof state>) => {
    setState((prev) => ({ ...prev, ...updates }));
  }, []);

  useEffect(() => {
    const handleResize = () => setState((prev) => {
      const isMobile = window.innerWidth <= 600;
      const enteringMobile = isMobile && !prev.isMobile && Boolean(prev.currentUser);
      return {
        ...prev,
        isMobile,
        isSmallMobile: window.innerWidth <= 320,
        ...(enteringMobile ? { showChatWindow: true, selectedIndex: prev.selectedIndex ?? 0 } : {}),
      };
    });
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (emojiPickerRef.current && !emojiPickerRef.current.contains(event.target as Node)) {
        updateState({ showEmojiPicker: false });
      }
    };
    if (state.showEmojiPicker) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [state.showEmojiPicker, updateState]);

  const handleUserSelect = useCallback((index: number) => {
    if (index >= 0 && index < userData.length) {
      updateState({
        currentUser: userData[index],
        commentList: userData[index].comments || [],
        selectedIndex: index,
        showChatWindow: state.isMobile
      });
    }
  }, [state.isMobile, updateState, userData]);

  const addComment = useCallback((newComment: Comment) => {
    const source = comments ?? state.commentList;
    const updatedComments = [...source, newComment];
    if (comments === undefined) updateState({ commentList: updatedComments });
    else onCommentsChange?.(updatedComments);
    onAddComment?.(newComment);
  }, [comments, onAddComment, onCommentsChange, state.commentList, updateState]);

  const handleAddComment = useCallback(() => {
    if (state.commentText.trim() && state.currentUser) {
      addComment({
        firstName: state.currentUser.firstName,
        lastName: state.currentUser.lastName,
        comment: state.commentText,
      });
      updateState({ commentText: "" });
    }
  }, [addComment, state.commentText, state.currentUser, updateState]);

  const handleEmojiSelect = useCallback((emoji: string) => {
    setState((prev) => ({
      ...prev,
      commentText: prev.commentText + emoji,
      showEmojiPicker: false
    }));
  }, []);

  const handleImageUpload = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file?.type.startsWith("image/") && state.currentUser) {
      const reader = new FileReader();
      reader.onloadend = () =>
        addComment({
          firstName: state.currentUser!.firstName,
          lastName: state.currentUser!.lastName,
          comment: "",
          image: reader.result as string,
        });
      reader.readAsDataURL(file);
    }
  }, [addComment, state.currentUser]);

  const stopVideoStream = useCallback(() => {
    const stream = videoRef.current?.srcObject as MediaStream;
    stream?.getTracks().forEach(track => track.stop());
  }, []);

  const capturePhoto = useCallback(() => {
    if (canvasRef.current && videoRef.current && state.currentUser) {
      const context = canvasRef.current.getContext("2d");
      canvasRef.current.width = videoRef.current.videoWidth;
      canvasRef.current.height = videoRef.current.videoHeight;
      context?.drawImage(videoRef.current, 0, 0, canvasRef.current.width, canvasRef.current.height);
      addComment({
        firstName: state.currentUser.firstName,
        lastName: state.currentUser.lastName,
        comment: "",
        image: canvasRef.current.toDataURL("image/png"),
      });
      updateState({ showCamera: false });
      stopVideoStream();
    }
  }, [addComment, state.currentUser, stopVideoStream, updateState]);

  const mediaItems = useMemo(() => {
    const items: { type: "image" | "video"; src: string }[] = [];
    userData.forEach(user => user.comments?.forEach(c => {
      if (c.image) items.push({ type: "image", src: c.image });
      if (c.video) items.push({ type: "video", src: c.video });
    }));
    return items;
  }, [userData]);

  const showUserList = chatScreenEnabled && (!state.isMobile || !state.showChatWindow);
  const showChat = !chatScreenEnabled || (state.isMobile ? state.showChatWindow : true);
  const hasCommentText = state.commentText.trim().length > 0;

  return (
    <Box {...rest} ref={ref} className={clsx("rds-comp-chat", state.isMobile && "rds-comp-chat--mobile", className)} sx={sx}>
      {showUserList && (
        <div className="rds-comp-chat__screen">
          <div className="rds-comp-chat__screen-header">
            <div className="rds-comp-chat__screen-header-title">Chat</div>
            <div className="rds-comp-chat__screen-header-icon">
              <span className="rds-comp-chat__screen-header-icon-filter"><FilterIcon /></span>
              <span><ChatIcon /></span>
            </div>
          </div>
          <div className="rds-comp-chat__screen-main">
            {userData.map((item, index) => (
              <Box key={`${item.firstName}-${item.lastName}-${item.time}`} component="div" className={`rds-comp-chat__user-item ${state.selectedIndex === index ? "rds-comp-chat__user-item--selected" : ""}`} sx={{ position: "relative" }} role="button" tabIndex={0} aria-pressed={state.selectedIndex === index} onClick={() => handleUserSelect(index)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); handleUserSelect(index); } }}>
                <div className="rds-comp-chat__user-item-inner"><RdsAvatar {...avatarPropsFor(item)} /></div>
                <div className="rds-comp-chat__user-time text-muted rds-comp-chat__user-time--absolute">{item.time}</div>
              </Box>
            ))}
          </div>
        </div>
      )}

      {showChat && (
        <div className={clsx("rds-comp-chat__window", !chatScreenEnabled && "rds-comp-chat__window--full-width")}>
          <div className="rds-comp-chat__window-header">
            {state.isMobile && chatScreenEnabled && (
              <button type="button" className="rds-comp-chat__back-btn" style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }} onClick={() => updateState({ showChatWindow: false, selectedIndex: null })} aria-label="Back to user list">
                <ArrowBackIcon fontSize="small" />
              </button>
            )}
            <div className={clsx("rds-comp-chat__window-header-title", state.isMobile && "rds-comp-chat__window-header-title--mobile")}>
              <RdsAvatar
                {...avatarPropsFor(state.currentUser)}
                size={state.isSmallMobile ? "smallest" : state.isMobile ? "small" : "medium"}
              />
            </div>
            <div className="rds-comp-chat__window-header-options">
              <div
                className={clsx("nav-tabs", state.isMobile && "nav-tabs--mobile")}
                role="tablist"
                aria-label="Chat sections"
              >
                {["chat", "media"].map(tab => (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={state.activeTab === tab}
                    className={clsx(
                      "nav-link",
                      state.activeTab === tab && "active",
                      state.isMobile && "nav-link--mobile"
                    )}
                    onClick={() => updateState({ activeTab: tab as "chat" | "media" })}
                  >
                    {tab.charAt(0).toUpperCase() + tab.slice(1)}
                  </button>
                ))}
              </div>
              <span className="rds-comp-chat__window-header-more"><MoreIcon /></span>
            </div>
          </div>

          <div className="rds-comp-chat__window-main">
            {state.activeTab === "chat" ? (
              <>
                {state.commentList.map((comment, commentIndex) => {
                  const isCurrentUser = comment.firstName === state.currentUser?.firstName && comment.lastName === state.currentUser?.lastName;
                  return (
                    <ChatMessage
                      key={`${comment.firstName}-${comment.lastName}-${comment.comment}-${commentIndex}`}
                      comment={comment}
                      isCurrentUser={isCurrentUser}
                      currentUserCommentBgColor={currentUserCommentBgColor}
                      otherUserCommentBgColor={otherUserCommentBgColor}
                      currentUserCommentTextColor={currentUserCommentTextColor}
                      otherUserCommentTextColor={resolvedOtherUserCommentTextColor}
                    />
                  );
                })}
                {state.currentUser?.messageStatus && <div className="rds-comp-chat__message-status">{state.currentUser.messageStatus}</div>}
              </>
            ) : (
              <section className="rds-comp-chat__media-grid" aria-label="Media gallery">
                {mediaItems.length === 0 ? <div className="text-muted">No media available</div> : mediaItems.map((m) => (
                  <div className="rds-comp-chat__media-item" key={m.src}>
                    {m.type === "image" ? <img src={m.src} alt="media" className="rds-comp-chat__comment-image" /> : (
                      <video src={m.src} controls aria-label="Media video" className="rds-comp-chat__comment-video">
                        <track kind="captions" srcLang="en" label="English captions" />
                      </video>
                    )}
                  </div>
                ))}
              </section>
            )}
          </div>

          <div className="rds-comp-chat__window-footer">
            {state.showEmojiPicker && (
              <div className="rds-comp-chat__emoji-popup" ref={emojiPickerRef}>
                <RdsCompEmojiGenerator 
                  onEmojiSelect={handleEmojiSelect}
                  maxEmojis={40}
                />
              </div>
            )}
            <div className="rds-comp-chat__footer-left">
              <RdsButton color="primary" changeLeftIcon="add" showLeftIcon layout="icon-only" variant="filled" aria-label="Attach file" disableRipple onClick={() => document.getElementById("fileUpload")?.click()} />
              <input id="fileUpload" className="rds-comp-chat__file-input" type="file" accept="image/*,video/*" aria-label="Upload file" onChange={handleImageUpload} />
              <button type="button" className="rds-comp-chat__emoji-btn" style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }} onClick={() => updateState({ showEmojiPicker: !state.showEmojiPicker })} aria-label="Open emoji picker"><EmojiIcon /></button>
            </div>
            <div className="rds-comp-chat__footer-center">
              <div className="rds-comp-chat__input-send">
                <div className="rds-comp-chat__input-wrapper">
                  <RdsInput className="rds-comp-chat__rds-input" layout="text" placeholder="Type comment..." size="small" aria-label="Type comment" value={state.commentText} onChange={(e) => updateState({ commentText: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleAddComment(); } }} />
                  <button
                    type="button"
                    className={clsx("rds-comp-chat__send-icon", hasCommentText && "rds-comp-chat__send-icon--active")}
                    onClick={handleAddComment}
                    aria-label="Send"
                  >
                    <SendIcon />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {state.showCamera && (
        <div className="rds-comp-chat__camera-modal">
          <video ref={videoRef} className="rds-comp-chat__video-feed" aria-label="Camera preview">
            <track kind="captions" srcLang="en" label="English captions" />
          </video>
          <button type="button" onClick={capturePhoto}>Capture Photo</button>
          <button type="button" onClick={() => { updateState({ showCamera: false }); stopVideoStream(); }}>Close</button>
          <canvas ref={canvasRef} className="rds-comp-chat__canvas-hidden" />
        </div>
      )}
    </Box>
  );
};

RdsCompChat.displayName = "RdsCompChat";
export default RdsCompChat;
