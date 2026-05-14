
  # Bakeshop Inventory System

  This is a code bundle for Bakeshop Inventory System. The original project is available at https://www.figma.com/design/egCrgJeJlJP2OHlegxAvPc/Bakeshop-Inventory-System.

  ## Running the code

  Run `npm i` to install the dependencies.

  Run `npm run dev` to start the development server.

  ## Firebase Realtime Database Notes

  The app now uses Firebase Realtime Database for backend data.

  Example usage from the data layer:

  ```ts
  import { subscribeRawMaterials, createRawMaterial } from './src/lib/db';

  const unsubscribe = subscribeRawMaterials((materials) => {
    console.log(materials);
  });

  await createRawMaterial({
    name: 'Flour',
    category: 'Dry Goods',
    quantity: 100,
    unit: 'kg',
    minStock: 20,
    batchNumber: 'FL-001',
    supplier: 'Manila Mills',
    costPerUnit: 45,
  });

  unsubscribe();
  ```
  