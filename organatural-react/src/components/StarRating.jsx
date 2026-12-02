export default function StarRating({ value = 0, onChange, size = 16 }) {
  const stars = [1, 2, 3, 4, 5];
  const interactive = Boolean(onChange);

  return (
    <div style={{ display: 'inline-flex', gap: 2 }}>
      {stars.map((star) => (
        <span
          key={star}
          onClick={() => interactive && onChange(star)}
          style={{
            cursor: interactive ? 'pointer' : 'default',
            color: star <= value ? '#d9892e' : '#d9d4ce',
            fontSize: size,
          }}
        >
          ★
        </span>
      ))}
    </div>
  );
}
