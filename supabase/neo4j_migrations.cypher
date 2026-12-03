DROP CONSTRAINT venture_name_unique IF EXISTS;
CREATE CONSTRAINT venture_key_unique IF NOT EXISTS FOR (v:Venture) REQUIRE v.key IS UNIQUE;
CREATE CONSTRAINT location_name_unique IF NOT EXISTS FOR (l:Location) REQUIRE l.name IS UNIQUE;
CREATE CONSTRAINT competitor_name_unique IF NOT EXISTS FOR (c:Competitor) REQUIRE c.name IS UNIQUE;
CREATE CONSTRAINT industry_name_unique IF NOT EXISTS FOR (i:Industry) REQUIRE i.name IS UNIQUE;
