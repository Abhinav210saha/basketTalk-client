const LABEL_FALLBACK = "Home";

const asString = (value) => String(value || "").trim();

const ensurePincode = (value) => asString(value).replace(/\D/g, "").slice(0, 6);

const normalizeAddress = (address = {}, index = 0) => ({
  id: asString(address.id || address._id),
  label: asString(address.label) || LABEL_FALLBACK,
  flatAndBlock: asString(address.flatAndBlock),
  societyAddress: asString(address.societyAddress),
  city: asString(address.city),
  state: asString(address.state),
  pincode: ensurePincode(address.pincode),
  landmark: asString(address.landmark),
  isDefault: Boolean(address.isDefault) && index === 0
});

const sortDefaultFirst = (addresses = []) =>
  [...addresses].sort((a, b) => Number(b.isDefault) - Number(a.isDefault));

export const normalizeAddressBook = (raw = []) => {
  const list = Array.isArray(raw) ? raw : [];
  const normalized = sortDefaultFirst(list).map((entry, index) => normalizeAddress(entry, index));
  if (!normalized.length) return [];

  if (!normalized.some((entry) => entry.isDefault)) normalized[0].isDefault = true;
  return normalized;
};

export const makeAddressLine = (address = {}) => {
  const head = [address.flatAndBlock, address.societyAddress].filter(Boolean).join(", ");
  const tail = [address.city, address.state].filter(Boolean).join(", ");
  const pin = asString(address.pincode);
  const location = [tail, pin ? `- ${pin}` : ""].filter(Boolean).join(" ").trim();
  const landmark = asString(address.landmark);
  return [head, location, landmark ? `Landmark: ${landmark}` : ""].filter(Boolean).join(", ");
};

export const makeAddressOptionLabel = (address = {}) => {
  const city = asString(address.city);
  return city ? `${address.label} - ${city}` : address.label || LABEL_FALLBACK;
};

export const getDefaultAddressId = (addresses = []) => {
  if (!addresses.length) return "";
  const preferred = addresses.find((entry) => entry.isDefault);
  return preferred?.id || addresses[0].id;
};
