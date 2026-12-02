import { Link } from 'react-router-dom';
import { assetUrl } from '../api/client';
import { cardPrice, formatMoney } from '../utils/money';

export default function ProductCard({ product }) {
  const [first, second] = product.images || [];
  const { now, was, from } = cardPrice(product);
  const soldOut = product.stock !== undefined && product.stock <= 0;

  return (
    <Link to={`/products/${product.slug}`} className="product-card">
      <div className="thumb">
        {first && <img src={assetUrl(first.url)} alt={product.title} loading="lazy" />}
        {second && <img className="thumb-hover" src={assetUrl(second.url)} alt="" loading="lazy" />}
        {soldOut ? <span className="badge badge-soldout">Sold out</span> : was && <span className="badge">Sale</span>}
      </div>
      <div className="card-info">
        <h3>{product.title}</h3>
        <div className="price-row">
          {was && <span className="was">{formatMoney(was)}</span>}
          <span className={`now ${was ? 'sale' : ''}`}>{from ? 'From ' : ''}{formatMoney(now)}</span>
        </div>
      </div>
    </Link>
  );
}
