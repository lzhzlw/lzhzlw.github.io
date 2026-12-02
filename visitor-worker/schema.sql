CREATE TABLE IF NOT EXISTS visits (
  country TEXT NOT NULL,
  lon INTEGER NOT NULL,
  lat INTEGER NOT NULL,
  views INTEGER NOT NULL DEFAULT 0 CHECK(views >= 0),
  PRIMARY KEY(country, lon, lat)
);
