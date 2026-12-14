// ── DiaryCard ─────────────────────────────────────────────────────────────────
 const DiaryCard = ({ diary, onViewDetails, onUpdate }) => (
  <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 mb-3 hover:border-blue-100 transition-colors">
    <div className="flex items-center justify-between mb-2">
      <div className="flex gap-2">
        <Badge status={diary.class} />
        <Badge status={diary.subject} />
      </div>
      <span className="text-xs text-gray-400">{diary.date}</span>
    </div>
    <p className="text-sm text-gray-700 mb-3 line-clamp-2">{diary.description}</p>
    <div className="flex gap-2">
      {onViewDetails && (
        <button onClick={() => onViewDetails(diary)} className="flex-1 py-2 bg-blue-50 text-blue-600 rounded-xl text-xs font-semibold hover:bg-blue-100 transition-colors">
          View Details
        </button>
      )}
      {onUpdate && (
        <button onClick={() => onUpdate(diary)} className="flex-1 py-2 bg-blue-600 text-white rounded-xl text-xs font-semibold hover:bg-blue-700 transition-colors">
          Update Homework
        </button>
      )}
    </div>
  </div>
);

export default DiaryCard;