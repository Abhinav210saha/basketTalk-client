import { Link } from "react-router-dom";
import { makeAddressLine, makeAddressOptionLabel } from "../utils/addressBook";

const LocateIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="1.8" />
    <circle cx="12" cy="12" r="2.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
    <path d="M12 2v3M22 12h-3M12 22v-3M2 12h3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const SearchIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="1.8" />
    <path d="m16.5 16.5 4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export default function LocationModal({
  open,
  isLoggedIn,
  savedAddresses = [],
  loadingAddresses = false,
  query,
  setQuery,
  onClose,
  onSearch,
  onUseCurrentLocation,
  onSelectSavedAddress,
  locating,
  searching
}) {
  if (!open) return null;

  return (
    <section className="locationModalBackdrop" role="dialog" aria-modal="true" aria-label="Choose location">
      <article className="locationModalCard">
        <button type="button" className="closeModalBtn" onClick={onClose} aria-label="Close">x</button>

        <h2>Change your location?</h2>

        <div className="locationModalActions">
          <form
            className="locationSearchBox"
            onSubmit={(e) => {
              e.preventDefault();
              onSearch();
            }}
          >
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search for an area or address"
            />
            <button type="submit" className="searchBtn" disabled={searching}>
              <SearchIcon />
            </button>
          </form>

          <button type="button" className="useLocationBtn" onClick={onUseCurrentLocation} disabled={locating}>
            <LocateIcon />
            <span>{locating ? "Detecting..." : "Use current location"}</span>
          </button>
        </div>

        {isLoggedIn ? (
          <div className="savedAddressPicker">
            <p className="savedAddressTitle">Choose saved address</p>
            {loadingAddresses ? <p className="savedAddressEmpty">Loading addresses...</p> : null}
            {!loadingAddresses && !savedAddresses.length ? (
              <p className="savedAddressEmpty">No saved address found. Add from account page.</p>
            ) : null}
            {!loadingAddresses && savedAddresses.length ? (
              <div className="savedAddressList">
                {savedAddresses.map((address) => (
                  <button
                    type="button"
                    className="savedAddressBtn"
                    key={address.id}
                    onClick={() => onSelectSavedAddress?.(address)}
                  >
                    <strong>
                      {makeAddressOptionLabel(address)}
                      {address.isDefault ? " (Default)" : ""}
                    </strong>
                    <small>{makeAddressLine(address)}</small>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ) : (
          <>
            <p className="modalOr">OR</p>
            <p className="modalHint"><Link to="/login" onClick={onClose}>Login</Link> to see your saved addresses</p>
          </>
        )}
      </article>
    </section>
  );
}
