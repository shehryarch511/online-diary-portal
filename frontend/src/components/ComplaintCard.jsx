// ── ComplaintCard ─────────────────────────────────────────────────────────────
 const ComplaintCard = ({ complaint, onView, onResolve, onRemove }) => (
  <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 mb-3 hover:border-gray-200 transition-colors">
    <div className="flex items-start justify-between mb-1">
      <p className="font-semibold text-sm text-gray-800 flex-1 pr-2 leading-snug">{complaint.title}</p>
      <Badge status={complaint.status} />
    </div>
    <div className="text-xs text-gray-500 mb-1">
      Against: <span className="font-medium">{complaint.against}</span> · {complaint.class}
    </div>
    <p className="text-xs text-gray-600 line-clamp-2 mb-3">{complaint.description}</p>
    <div className="flex items-center justify-between">
      <span className="text-xs text-gray-400">{complaint.date}</span>
      <div className="flex gap-2">
        {onView && <button onClick={() => onView(complaint)} className="text-xs text-blue-600 font-semibold hover:underline">Details →</button>}
        {onResolve && complaint.status !== "Resolved" && (
          <button onClick={() => onResolve(complaint.id)} className="text-xs text-emerald-600 font-semibold hover:underline">Resolve</button>
        )}
        {onRemove && (
          <button onClick={() => onRemove(complaint.id)} className="text-xs text-red-500 hover:text-red-700">
            <Icon name="trash" size={14} />
          </button>
        )}
      </div>
    </div>
  </div>
);
export default ComplaintCard;