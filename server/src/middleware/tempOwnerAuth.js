/**
 * Temporary Owner Authentication Stub
 * Unblocks Member 2 (PG Listings & Owner Portal) while Member 1's JWT auth
 * middleware is in progress. Swap this middleware out once auth is merged.
 */
export const tempOwnerAuth = (req, res, next) => {
  req.user = {
    id: '65f000000000000000000001',
    role: 'owner',
  };
  next();
};

export default tempOwnerAuth;
