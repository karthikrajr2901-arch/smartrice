import { useState } from 'react';
import './ProductReviews.css';

const MOCK_REVIEWS = [
  {
    id: 1,
    name: 'Sarah Jenkins',
    rating: 5,
    date: 'Oct 12, 2026',
    comment: 'Absolutely love this rice! The grains are long and fluffy, perfect for my Sunday biryani. Highly recommended.',
    verified: true
  },
  {
    id: 2,
    name: 'Rahul Patel',
    rating: 4,
    date: 'Oct 05, 2026',
    comment: 'Great quality, but the delivery took a day longer than expected. The taste is authentic.',
    verified: true
  },
  {
    id: 3,
    name: 'Emily Chen',
    rating: 5,
    date: 'Sep 28, 2026',
    comment: 'My family noticed the difference immediately. It cooks perfectly every time without getting sticky.',
    verified: false
  }
];

export default function ProductReviews({ productId }) {
  const [reviews, setReviews] = useState(MOCK_REVIEWS);
  const [isWriting, setIsWriting] = useState(false);
  const [newReview, setNewReview] = useState({ rating: 5, comment: '', name: 'Current User' });

  // Calculate stats
  const totalReviews = reviews.length;
  const avgRating = reviews.reduce((acc, rev) => acc + rev.rating, 0) / totalReviews;
  
  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  reviews.forEach(r => { distribution[r.rating]++; });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!newReview.comment.trim()) {
      alert("Please enter a comment.");
      return;
    }
    
    const addedReview = {
      id: Date.now(),
      name: newReview.name,
      rating: Number(newReview.rating),
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      comment: newReview.comment,
      verified: true // assume user bought it in this mock
    };

    setReviews([addedReview, ...reviews]);
    setIsWriting(false);
    setNewReview({ rating: 5, comment: '', name: 'Current User' });
  };

  const renderStars = (rating) => {
    return '★'.repeat(rating) + '☆'.repeat(5 - rating);
  };

  return (
    <div className="product-reviews-container">
      <h2 className="section-title">Customer Reviews</h2>
      
      <div className="reviews-dashboard">
        {/* Left: Summary */}
        <div className="reviews-summary">
          <div className="average-rating-box">
            <span className="avg-number">{avgRating.toFixed(1)}</span>
            <div className="avg-stars">{renderStars(Math.round(avgRating))}</div>
            <span className="total-reviews-text">Based on {totalReviews} reviews</span>
          </div>
          
          <div className="rating-distribution">
            {[5, 4, 3, 2, 1].map(star => {
              const count = distribution[star];
              const percentage = (count / totalReviews) * 100;
              return (
                <div className="dist-row" key={star}>
                  <span className="dist-star-label">{star} Star</span>
                  <div className="dist-bar-bg">
                    <div className="dist-bar-fill" style={{ width: `${percentage}%` }}></div>
                  </div>
                  <span className="dist-count">{count}</span>
                </div>
              );
            })}
          </div>

          {!isWriting && (
            <button className="btn-write-review" onClick={() => setIsWriting(true)}>
              Write a Review
            </button>
          )}
        </div>

        {/* Right: Review List & Form */}
        <div className="reviews-list-area">
          {isWriting && (
            <div className="write-review-form animate-in">
              <h3>Write Your Review</h3>
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label>Rating</label>
                  <select 
                    value={newReview.rating} 
                    onChange={(e) => setNewReview({...newReview, rating: e.target.value})}
                  >
                    <option value="5">5 Stars - Excellent</option>
                    <option value="4">4 Stars - Good</option>
                    <option value="3">3 Stars - Average</option>
                    <option value="2">2 Stars - Poor</option>
                    <option value="1">1 Star - Terrible</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Your Review</label>
                  <textarea 
                    rows="4" 
                    placeholder="What did you like or dislike about this rice?"
                    value={newReview.comment}
                    onChange={(e) => setNewReview({...newReview, comment: e.target.value})}
                  ></textarea>
                </div>
                <div className="form-actions">
                  <button type="button" className="btn-cancel" onClick={() => setIsWriting(false)}>Cancel</button>
                  <button type="submit" className="btn-submit">Submit Review</button>
                </div>
              </form>
            </div>
          )}

          <div className="reviews-list">
            {reviews.map(review => (
              <div className="review-card" key={review.id}>
                <div className="review-header">
                  <div className="reviewer-info">
                    <div className="reviewer-avatar">{review.name.charAt(0)}</div>
                    <div>
                      <h4 className="reviewer-name">
                        {review.name}
                        {review.verified && <span className="verified-badge">✓ Verified Purchase</span>}
                      </h4>
                      <div className="review-stars">{renderStars(review.rating)}</div>
                    </div>
                  </div>
                  <span className="review-date">{review.date}</span>
                </div>
                <p className="review-comment">{review.comment}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
