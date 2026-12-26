import { Link } from 'react-router-dom';
import { SITE } from '../siteConfig';
import { InstagramIcon, YoutubeIcon } from './Icons';
import SnowCap from './SnowCap';

export default function Footer() {
  return (
    <footer className="site-footer">
      <SnowCap className="snow-cap-footer" />
      <div className="footer-grid">
        <div>
          <h4>Explore</h4>
          <ul>
            <li><Link to="/">Home</Link></li>
            <li><Link to="/collections/all">All Products</Link></li>
            <li><Link to="/blog">Our Journey</Link></li>
            <li><Link to="/wishlist">My Wishlist</Link></li>
            <li><Link to="/pages/about-us">About Us</Link></li>
          </ul>
        </div>

        <div>
          <h4>Policies</h4>
          <ul>
            <li><Link to="/policies/privacy-policy">Privacy Policy</Link></li>
            <li><Link to="/pages/terms-of-service">Terms of Service</Link></li>
            <li><Link to="/pages/shiping-policies">Shipping Policy</Link></li>
            <li><Link to="/pages/refund-cancellations">Refund &amp; Cancellations</Link></li>
          </ul>
        </div>

        <div className="footer-help">
          <h4>Need Help?</h4>
          <p>
            <a href={SITE.whatsappLink} target="_blank" rel="noreferrer">WhatsApp</a>: {SITE.whatsapp}
            <br />
            Email: {SITE.email}
          </p>
          <p>Address: {SITE.address}</p>
          <div className="footer-market-pill" style={{ marginTop: 6, marginBottom: 14 }}>
            Also available on Amazon • Flipkart
          </div>
          <div className="footer-social">
            <a href={SITE.social.instagram} target="_blank" rel="noreferrer" aria-label="Instagram"><InstagramIcon /></a>
            <a href={SITE.social.youtube} target="_blank" rel="noreferrer" aria-label="YouTube"><YoutubeIcon /></a>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} {SITE.name}. Crafted with pure natural ingredients in Indore.</span>
        <Link to="/policies/privacy-policy">Privacy Policy</Link>
      </div>
    </footer>
  );
}
