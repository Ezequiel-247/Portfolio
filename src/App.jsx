import Header from './components/Header';
import Main from './components/Main';
import Proyectos from './components/Proyectos';
import Contactame from './components/Contactame';
import Habilidades from './components/Habilidades';
import { LanguageProvider } from './context/LanguageContext.jsx';
import { PaginaProvider } from './context/PaginaContext.jsx';
import ScrollToTop from './components/ScrollToTop';
import Chatbot from './components/Chatbot.jsx';

function App() {
    return (
        <LanguageProvider>
        <PaginaProvider>
            <Header />
            {/* <main> envuelve todo el contenido principal (inicio, stack y proyectos);
                header, contacto/footer y widgets flotantes quedan afuera. */}
            <main>
                <Main />
                <Habilidades />
                <Proyectos />
            </main>
            <Contactame />
            <ScrollToTop />
            <Chatbot />
        </PaginaProvider>
        </LanguageProvider>
    );
}

export default App;
