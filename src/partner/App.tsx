import React from 'react';
import { useMerchantStore } from './hooks/useMerchantStore';
import { MerchantOnboarding } from './components/MerchantOnboarding';
import { MerchantDashboard } from './components/MerchantDashboard';

export default function App() {
  const {
    partners,
    currentShop,
    myFoods,
    myOrders,
    toastMsg,
    reloadAll,
    selectPartner,
    switchOutOfShop,
    createStore,
    updateStoreProfile,
    toggleStoreOpen,
    addDish,
    updateDish,
    toggleDishAvailable,
    deleteDish,
    advanceOrder,
    cancelOrder
  } = useMerchantStore();

  return (
    <>
      {currentShop ? (
        <MerchantDashboard
          key={currentShop.id}
          shop={currentShop}
          foods={myFoods}
          orders={myOrders}
          onRefresh={reloadAll}
          onSwitchStore={switchOutOfShop}
          onToggleStoreOpen={toggleStoreOpen}
          onUpdateProfile={updateStoreProfile}
          onAddDish={addDish}
          onUpdateDish={updateDish}
          onToggleDishAvailable={toggleDishAvailable}
          onDeleteDish={deleteDish}
          onAdvanceOrder={advanceOrder}
          onCancelOrder={cancelOrder}
        />
      ) : (
        <MerchantOnboarding
          partners={partners}
          onSelectPartner={selectPartner}
          onCreateStore={createStore}
        />
      )}

      {toastMsg ? (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-[#0F172A] px-4 py-2.5 text-[13px] font-bold text-white shadow-lg"
        >
          {toastMsg}
        </div>
      ) : null}
    </>
  );
}
