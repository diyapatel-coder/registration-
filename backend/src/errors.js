class ApiError extends Error {
  constructor(status, code, message, extra = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}
class NotFoundError extends Error {}
class VersionConflictError extends Error {
  constructor(currentVersion) {
    super("version conflict");
    this.currentVersion = currentVersion;
  }
}
class UsernameTakenError extends Error { constructor() { super("username taken"); this.name = "UsernameTakenError"; } }

module.exports = { ApiError, NotFoundError, VersionConflictError, UsernameTakenError };
