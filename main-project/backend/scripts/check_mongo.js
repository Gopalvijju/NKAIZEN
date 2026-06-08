const { MongoClient } = require('mongodb');

// Connection details from user
const uri = 'mongodb+srv://avijayuss_db_user:izcit5ieM8s7aIxJ@nkaizen.yiv0zuy.mongodb.net/?retryWrites=true&w=majority';

async function main(){
  const client = new MongoClient(uri);
  try{
    await client.connect();
    const admin = client.db().admin();
    const dbs = await admin.listDatabases();
    console.log('Connected. Databases:');
    for (const d of dbs.databases){
      console.log(' -', d.name);
      try{
        const cols = await client.db(d.name).listCollections().toArray();
        console.log('   collections:', cols.map(c => c.name).join(', ') || '(none)');
      } catch(e){
        console.log('   (could not list collections)', e.message);
      }
    }
  } catch (err) {
    console.error('Connection failed:', err && err.message ? err.message : err);
    process.exitCode = 1;
  } finally{
    await client.close();
  }
}

main();
