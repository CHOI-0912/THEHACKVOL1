import { createRoot } from 'react-dom/client';
import Experience from '../../src/onorder/Experience';
import '../../src/index.css';

createRoot(document.getElementById('root')!).render(<Experience demo storeId="demo-store" />);
