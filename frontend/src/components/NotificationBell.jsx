import React, { useState, useEffect, useRef } from "react";
import { Bell, DollarSign, Megaphone, CheckCheck, X } from "lucide-react";

const formatNotifDate = (raw) => {
  if (!raw) return "";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw);
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

const NotificationBell = ({
  notifications = [],
  storageKey = "default",
  onOpen,
  onNewNotification,
}) => {
  const [open, setOpen] = useState(false);
  const [readIds, setReadIds] = useState(() => {
    try {
      const raw = localStorage.getItem(`diaryportal_read_notifs_${storageKey}`);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const panelRef = useRef(null);
  const initializedRef = useRef(false);
  const seenIdsRef = useRef(new Set());
  const onNewRef = useRef(onNewNotification);

  useEffect(() => {
    onNewRef.current = onNewNotification;
  }, [onNewNotification]);

  // Sync readIds when user switches account
  useEffect(() => {
    try {
      const raw = localStorage.getItem(`diaryportal_read_notifs_${storageKey}`);
      setReadIds(raw ? JSON.parse(raw) : []);
    } catch {
      setReadIds([]);
    }
    initializedRef.current = false;
    seenIdsRef.current = new Set();

    // If user genuinely has 0 notifications on initial load, arm live detection after initial sync
    const timer = setTimeout(() => {
      initializedRef.current = true;
    }, 1800);
    return () => clearTimeout(timer);
  }, [storageKey]);

  // Detect brand-new incoming notifications during live session and fire toast callback
  useEffect(() => {
    const currentIds = notifications.map((n) => n.uid);
    if (!initializedRef.current) {
      if (currentIds.length > 0) {
        currentIds.forEach((id) => seenIdsRef.current.add(id));
        initializedRef.current = true;
      }
      return;
    }

    const newlyArrived = notifications.filter((n) => !seenIdsRef.current.has(n.uid));
    if (newlyArrived.length > 0) {
      newlyArrived.forEach((n) => seenIdsRef.current.add(n.uid));
      if (onNewRef.current) {
        onNewRef.current(newlyArrived[0]);
      }
    }
  }, [notifications]);

  // Close popover on outside click
  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const persistRead = (nextIds) => {
    setReadIds(nextIds);
    try {
      localStorage.setItem(`diaryportal_read_notifs_${storageKey}`, JSON.stringify(nextIds));
    } catch {}
  };

  const unreadList = notifications.filter((n) => !readIds.includes(n.uid));
  const unreadCount = unreadList.length;

  const markAsRead = (uid) => {
    if (readIds.includes(uid)) return;
    persistRead([...readIds, uid]);
  };

  const markAllRead = () => {
    const allIds = Array.from(new Set([...readIds, ...notifications.map((n) => n.uid)]));
    persistRead(allIds);
  };

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (next && onOpen) {
      onOpen();
    }
  };

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={handleToggle}
        className={`relative inline-flex items-center justify-center w-10 h-10 rounded-xl border transition-all cursor-pointer ${
          open
            ? "bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-500/25"
            : unreadCount > 0
            ? "bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200"
            : "bg-slate-100/80 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 border-slate-200/70"
        }`}
        title="Notifications"
        aria-label="Notifications"
      >
        <Bell size={18} className={unreadCount > 0 && !open ? "animate-pulse" : ""} />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-rose-500 text-white text-[10px] font-extrabold flex items-center justify-center shadow-sm ring-2 ring-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2.5 w-[330px] sm:w-[410px] bg-white rounded-[26px] border border-slate-200/90 shadow-[0_24px_60px_-15px_rgba(15,23,42,0.22)] z-[200] overflow-hidden animate-fade-in">
          {/* Header */}
          <div className="px-5 py-4 bg-gradient-to-r from-indigo-50/80 via-white to-sky-50/70 border-b border-slate-100 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bell size={16} className="text-indigo-600" />
              <h4 className="font-display text-sm font-extrabold text-slate-900">
                Notifications
              </h4>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200 text-[10px] font-extrabold">
                  {unreadCount} New
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="px-2.5 py-1 rounded-lg bg-white hover:bg-indigo-50 text-indigo-600 border border-indigo-200/70 text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer"
                >
                  <CheckCheck size={12} /> Mark all read
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Close notifications"
              >
                <X size={14} />
              </button>
            </div>
          </div>

          {/* Notification Items */}
          <div className="max-h-[420px] overflow-y-auto divide-y divide-slate-100">
            {notifications.length === 0 ? (
              <div className="py-12 px-6 text-center space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                  <Bell size={22} />
                </div>
                <p className="text-sm font-extrabold text-slate-700">No Notifications</p>
              </div>
            ) : (
              notifications.map((item) => {
                const isUnread = !readIds.includes(item.uid);
                const isFinance = item.kind === "finance";
                return (
                  <div
                    key={item.uid}
                    onClick={() => markAsRead(item.uid)}
                    className={`p-4 transition-colors cursor-pointer ${
                      isUnread
                        ? isFinance
                          ? "bg-emerald-50/55 hover:bg-emerald-50"
                          : "bg-indigo-50/50 hover:bg-indigo-50/80"
                        : "bg-white hover:bg-slate-50/80"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                          isFinance
                            ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
                            : "bg-indigo-100 text-indigo-700 border border-indigo-200"
                        }`}
                      >
                        {isFinance ? <DollarSign size={16} /> : <Megaphone size={16} />}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider ${
                                isFinance
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-indigo-100 text-indigo-800"
                              }`}
                            >
                              {item.badge || (isFinance ? "Finance" : "Principal")}
                            </span>
                            {item.amount && (
                              <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-extrabold">
                                {item.amount}
                              </span>
                            )}
                            {item.status && isFinance && (
                              <span
                                className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase ${
                                  String(item.status).toLowerCase() === "paid"
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                    : "bg-rose-50 text-rose-700 border border-rose-200"
                                }`}
                              >
                                {item.status}
                              </span>
                            )}
                          </div>
                          {isUnread && (
                            <span className="w-2 h-2 rounded-full bg-indigo-600 shrink-0" />
                          )}
                        </div>

                        <h5 className="text-xs sm:text-sm font-extrabold text-slate-900 leading-snug">
                          {item.title}
                        </h5>

                        {item.message && (
                          <p className="text-xs font-medium text-slate-600 leading-relaxed">
                            {item.message}
                          </p>
                        )}

                        <div className="flex items-center justify-between gap-2 pt-1 text-[10px] font-bold text-slate-400">
                          <span>{item.meta || "From Principal"}</span>
                          <span>{formatNotifDate(item.date)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
