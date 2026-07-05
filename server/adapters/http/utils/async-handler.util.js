export function asyncHandler(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

export function sendServiceError(res, error) {
  const status = error.status || 500;
  const body = { error: error.message || "Internal server error" };
  if (error.opensAt) body.opensAt = error.opensAt;
  return res.status(status).json(body);
}
