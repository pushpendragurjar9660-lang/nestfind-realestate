const mongoose = require("mongoose");

const inspectMongoUri = (mongoUri) => {
  try {
    const parsedUri = new URL(mongoUri);
    const schemeValid = ["mongodb:", "mongodb+srv:"].includes(parsedUri.protocol);
    const databaseName = decodeURIComponent(
      parsedUri.pathname.replace(/^\//, "").split("/")[0] || ""
    );
    const authSource = parsedUri.searchParams.get("authSource")?.trim() || "";
    const rawAuthority = mongoUri.match(/^mongodb(?:\+srv)?:\/\/([^/?#]*)/i)?.[1];
    const delimiterIndex = rawAuthority?.lastIndexOf("@") ?? -1;
    const rawUserInfo =
      delimiterIndex >= 0 ? rawAuthority.slice(0, delimiterIndex) : "";
    const passwordSeparator = rawUserInfo.indexOf(":");
    const rawUsername =
      passwordSeparator >= 0 ? rawUserInfo.slice(0, passwordSeparator) : rawUserInfo;
    const rawPassword =
      passwordSeparator >= 0 ? rawUserInfo.slice(passwordSeparator + 1) : "";
    let percentEncodingValid = true;

    for (const credential of [parsedUri.username, parsedUri.password]) {
      try {
        decodeURIComponent(credential);
      } catch {
        percentEncodingValid = false;
      }
    }

    const reservedCredentialCharacterUnencoded = /[$:/?#[\]@]/.test(
      `${rawUsername}${rawPassword}`
    );
    const credentialsPresent = Boolean(parsedUri.username && parsedUri.password);

    return {
      uriParses: true,
      schemeValid,
      hostConfigured: Boolean(parsedUri.hostname),
      usesSrv: parsedUri.protocol === "mongodb+srv:",
      credentialsPresent,
      credentialEncodingValid:
        credentialsPresent && percentEncodingValid && !reservedCredentialCharacterUnencoded,
      databaseConfigured: Boolean(databaseName),
      databasePathIsAdmin: databaseName === "admin",
      authSourceExplicitInUri: Boolean(authSource),
      explicitAuthSourceIsAdmin: authSource === "admin",
      explicitAuthSourceMatchesDatabasePath: authSource
        ? authSource === databaseName
        : null,
      authSourceDefaultsToDatabase:
        parsedUri.protocol === "mongodb:" && !authSource && Boolean(databaseName),
    };
  } catch {
    return {
      uriParses: false,
      schemeValid: false,
      hostConfigured: false,
      usesSrv: false,
      credentialsPresent: false,
      credentialEncodingValid: false,
      databaseConfigured: false,
      databasePathIsAdmin: false,
      authSourceExplicitInUri: false,
      explicitAuthSourceIsAdmin: false,
      explicitAuthSourceMatchesDatabasePath: null,
      authSourceDefaultsToDatabase: false,
    };
  }
};

const hasNestedError = (error, matches, visited = new Set()) => {
  if (!error || typeof error !== "object" || visited.has(error)) {
    return false;
  }
  visited.add(error);

  if (matches(error)) {
    return true;
  }

  const nestedErrors = [
    error.cause,
    error.reason,
    error.error,
    ...(Array.isArray(error.errors) ? error.errors : []),
  ];

  if (error.errors && !Array.isArray(error.errors)) {
    nestedErrors.push(...Object.values(error.errors));
  }

  if (error.servers instanceof Map) {
    nestedErrors.push(...[...error.servers.values()].map((server) => server.error));
  }

  return nestedErrors.some((nestedError) =>
    hasNestedError(nestedError, matches, visited)
  );
};

const getConnectionFailureMessage = (error) => {
  const hasAuthenticationError = hasNestedError(
    error,
    (candidate) =>
      Number(candidate.code) === 8000 ||
      /bad auth|authentication failed/i.test(candidate.message || "")
  );

  if (hasAuthenticationError) {
    return [
      "MongoDB Atlas rejected authentication.",
      "Verify the Atlas database username and password, URL-encode reserved characters in the password,",
      "and set authSource to the database where the Atlas database user was created.",
    ].join(" ");
  }

  const hasParseError = hasNestedError(
    error,
    (candidate) =>
      candidate.name === "MongoParseError" ||
      /invalid connection string/i.test(candidate.message || "")
  );
  if (hasParseError) {
    return "MongoDB connection string is invalid. Check its scheme, host, and URL encoding.";
  }

  const dnsErrorCodes = new Set(["EBADRESP", "ENOTFOUND", "ESERVFAIL"]);
  const hasDnsError = hasNestedError(
    error,
    (candidate) => dnsErrorCodes.has(candidate.code)
  );
  if (hasDnsError) {
    return "MongoDB hostname DNS lookup failed. Verify the Atlas cluster hostname and local DNS/SRV access.";
  }

  const networkErrorCodes = new Set([
    "ECONNREFUSED",
    "ECONNRESET",
    "ENETUNREACH",
    "ETIMEDOUT",
  ]);
  const hasNetworkError = hasNestedError(
    error,
    (candidate) =>
      candidate.name === "MongooseServerSelectionError" ||
      networkErrorCodes.has(candidate.code) ||
      /IP address|timed out|could not connect to any servers/i.test(
        candidate.message || ""
      )
  );
  if (hasNetworkError) {
    return "MongoDB cluster is unreachable. Check the Atlas host, cluster status, and Network Access IP allowlist.";
  }

  return "MongoDB connection failed. Check Atlas availability and the MONGO_URI configuration.";
};

const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI?.trim();
  if (!mongoUri) {
    console.error("MongoDB config check:", {
      uriLoaded: false,
      credentialsPresent: false,
    });
    throw new Error("Missing required MONGO_URI environment variable.");
  }

  const uriDiagnostics = inspectMongoUri(mongoUri);
  console.log("MongoDB config check:", {
    uriLoaded: true,
    ...uriDiagnostics,
  });

  if (uriDiagnostics.authSourceDefaultsToDatabase) {
    console.warn(
      "MONGO_URI uses mongodb:// with a database path but no authSource; MongoDB will authenticate against that database. Confirm it matches the Atlas database user's authentication database."
    );
  }

  try {
    await mongoose.connect(mongoUri, {
      dbName: "realestate",
      serverSelectionTimeoutMS: 10000,
    });

    console.log("MongoDB connected successfully.");
    return mongoose.connection;
  } catch (error) {
    const safeMessage = getConnectionFailureMessage(error);
    console.error(safeMessage);
    throw new Error(safeMessage);
  }
};

module.exports = connectDB;
