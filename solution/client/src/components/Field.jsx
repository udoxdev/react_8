// ✅ ГОТОВО (з уроку 7). Поле форми з підписом і помилкою.
export default function Field({ label, error, ...input }) {
  return (
    <label className={'field' + (error ? ' has-error' : '')}>
      <span>{label}</span>
      <input {...input} />
      {error && <small>{error}</small>}
    </label>
  )
}
