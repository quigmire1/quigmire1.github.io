// Card RAG Lab · proposed Neo4j schema v1
// Run statements separately in a dedicated PoC database using a migration role.
CREATE CONSTRAINT card_id IF NOT EXISTS FOR (n:Card) REQUIRE n.id IS UNIQUE;
CREATE CONSTRAINT benefit_id IF NOT EXISTS FOR (n:Benefit) REQUIRE n.id IS UNIQUE;
CREATE CONSTRAINT merchant_id IF NOT EXISTS FOR (n:Merchant) REQUIRE n.id IS UNIQUE;
CREATE CONSTRAINT category_id IF NOT EXISTS FOR (n:Category) REQUIRE n.id IS UNIQUE;
CREATE CONSTRAINT exclusion_id IF NOT EXISTS FOR (n:Exclusion) REQUIRE n.id IS UNIQUE;
CREATE CONSTRAINT card_name IF NOT EXISTS FOR (n:Card) REQUIRE n.name IS UNIQUE;
CREATE CONSTRAINT merchant_name IF NOT EXISTS FOR (n:Merchant) REQUIRE n.name IS UNIQUE;
CREATE CONSTRAINT category_name IF NOT EXISTS FOR (n:Category) REQUIRE n.name IS UNIQUE;
// Nodes and relationships appear after data ingestion:
// (:Card {id,name,annualFee})-[:HAS_BENEFIT]->(:Benefit {id,rate,monthlyLimit,minSpend})
// (:Benefit)-[:APPLIES_TO]->(:Merchant {id,name})-[:IN_CATEGORY]->(:Category {id,name})
// (:Benefit)-[:EXCLUDES]->(:Exclusion {id,name})
// Use identical business IDs and values in PostgreSQL. No data is created by this script.
