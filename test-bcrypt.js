const bcrypt = require('bcryptjs');

const password = 'forest shark tower cherry';
const hash = '$2b$12$31xy002VZa1qaVtf6DKBeuZZ5AxuAWbcE978AQPUEoGTN2DpeT8QW';

console.log('Testing bcrypt:');
console.log('Password:', password);
console.log('Hash:', hash);

bcrypt.compare(password, hash).then(result => {
  console.log('bcrypt.compare result:', result);
}).catch(err => {
  console.log('bcrypt.compare error:', err);
});