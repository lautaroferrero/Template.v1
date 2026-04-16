import React, { createContext, useContext } from 'react';
import { BrowserRouter, Route, Routes, Navigate } from 'react-router-dom';
import { BaseCoordinator } from '@coordinators/base/BaseCoordinator';

const CoordinatorContext = createContext<AppCoordinator | null>(null);

export function useAppCoordinator(): AppCoordinator {
  const coordinator = useContext(CoordinatorContext);
  if (!coordinator) throw new Error('useAppCoordinator debe usarse dentro de AppCoordinator');
  return coordinator;
}

export class AppCoordinator extends BaseCoordinator {
  start(): void {
    // La navegación se maneja vía React Router en el componente AppCoordinatorProvider
  }
}

const coordinatorInstance = new AppCoordinator();

export function AppCoordinatorProvider(): React.ReactElement {
  return (
    <CoordinatorContext.Provider value={coordinatorInstance}>
      <BrowserRouter>
        <Routes>
          {/* Agregar rutas aquí a medida que se crean las screens */}
          {/* <Route path="/login" element={<LoginView />} /> */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </CoordinatorContext.Provider>
  );
}
