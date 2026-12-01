// Add genuine customer reviews here. The section shows an empty state until then.
const reviews: { name: string; rating: number; text: string }[] = [];

export function Reviews() {
  return <section className="reviews">
    <p className="eyebrow">Reviews</p><h2>What customers say</h2>
    {!reviews.length ? <p className="muted">No reviews yet.</p> : <div className="review-list">{reviews.map(r => <figure key={r.name + r.text}><p aria-label={`${r.rating} out of 5 stars`}>{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</p><blockquote>{r.text}</blockquote><figcaption>{r.name}</figcaption></figure>)}</div>}
  </section>;
}
