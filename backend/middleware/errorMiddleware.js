export const httpError = (status, message) => Object.assign(new Error(message), { status });

export const notFound = (req, res, next) => {
  next(httpError(404, `Not Found - ${req.originalUrl}`));
};

export const errorHandler = (err, req, res, next) => {
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({
    message: status >= 500 ? "Something went wrong" : err.message,
  });
};
