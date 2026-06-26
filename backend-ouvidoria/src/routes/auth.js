const router = require('express').Router();
const { cadastro, login, me, alterarSenha } = require('../controllers/authController');
const { authMiddleware } = require('../middleware/auth');

router.post('/cadastro',     cadastro);
router.post('/login',        login);
router.get('/me',            authMiddleware, me);
router.put('/senha',         authMiddleware, alterarSenha);

module.exports = router;
