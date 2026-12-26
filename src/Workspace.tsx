import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from './lib/supabaseClient'
import { fetchPurchaseHistory, usePurchaseHistory } from './hooks/usePurchaseHistory'
import { previewPurchase, purchaseFingerprint } from './lib/purchases'
import { fetchLists, useShoppingLists } from './hooks/useShoppingLists'
import { fetchCategories, useCategories } from './hooks/useCategories'
import { fetchCatalog, useProductCatalog } from './hooks/useProductCatalog'
import { useRoute } from './hooks/useRoute'
import { NEW_LIST_HASH, clearSharedText, parseItemLines, readSharedText } from './lib/sharedText'
import { captureInvite, clearInvite, memoryForSharedList, readInvite, withOwnCategories } from './lib/sharing'
import { uploadItemImage, deleteItemImage, uploadCatalogImage, deleteCatalogImage } from './lib/imageUpload'
import { rememberProductPhoto } from './lib/productPhotos'
import { buildItemMemory } from './lib/itemSuggestions'
import { buildCatalogMap, normalizeProductName } from './lib/productCatalog'
import { buildBackup, downloadBackup, MAX_BACKUP_BYTES, parseBackup } from './lib/backup'
import { embedBackupImages, restoreBackupImages } from './lib/backupImages'
import { readAllPages } from './lib/pagination'
import { CURRENCIES, setCurrency, setTheme, usePrefs } from './lib/prefs'
import { clearCache } from './lib/cache'
import { startPrefsSync } from './lib/prefsSync'
import { deleteAccount } from './lib/account'
import { clearOutbox, enqueue, isFinishQueued, getFailedCount, getOutboxUser, getOutboxVersion, getPendingCount, onOutboxError, saveOutbox, whenOutboxIdle } from './lib/outbox'
import { showToast } from './lib/toast'
import { confirmDialog } from './lib/confirm'
import { pluralize } from './lib/format'
import { TabBar } from './components/TabBar'
import { ToastHost } from './components/Overlays'
import { SyncBanner } from './components/SyncBanner'
import { SkeletonList } from './components/Skeleton'
import type { Item, Purchase, ShoppingList } from './types'
import styles from './App.module.css'

import { ScreenLoading } from './components/ScreenLoading'

const History = lazy(() => import('./components/History').then((module) => ({ default: module.History })))
const Home = lazy(() => import('./components/Home').then((module) => ({ default: module.Home })))
const Categories = lazy(() => import('./components/Categories').then((module) => ({ default: module.Categories })))
const Products = lazy(() => import('./components/Products').then((module) => ({ default: module.Products })))
const ListDetail = lazy(() => import('./components/ListDetail').then((module) => ({ default: module.ListDetail })))
const ImportItemsSheet = lazy(() => import('./components/ImportItemsSheet').then((module) => ({ default: module.ImportItemsSheet })))
const JoinListSheet = lazy(() => import('./components/JoinListSheet').then((module) => ({ default: module.JoinListSheet })))
const Settings = lazy(() => import('./components/Settings').then((module) => ({ default: module.Settings })))
const SyncRecoverySheet = lazy(() => import('./components/SyncRecoverySheet').then((module) => ({ default: module.SyncRecoverySheet })))

export default function Workspace({ user }: { user: User }) {
  const userId = user.id
  const preferences = usePrefs()
  const activeRef = useRef(true)
  useEffect(() => {
    activeRef.current = true
    return () => { activeRef.current = false }
  }, [])
  useEffect(() => startPrefsSync(userId), [userId])
  const [backupBusy, setBackupBusy] = useState(false)
  const [backupStatus, setBackupStatus] = useState('')
  const [reviewingSync, setReviewingSync] = useState(false)
  const { route, openList, closeList, setTab } = useRoute()
  const [startCreating] = useState(() => window.location.hash === NEW_LIST_HASH)
  const [shared, setShared] = useState(() => parseItemLines(readSharedText() ?? ''))
  const [invite, setInvite] = useState(readInvite)
  const joinedListRef = useRef<string | null>(null)
  // Con la app ya abierta, tocar el enlace solo cambia el hash.
  useEffect(() => {
    const onHashChange = () => { const token = captureInvite(); if (token) setInvite(token) }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])
  // El atajo se usa una sola vez: recargar no vuelve a abrir el panel.
  useEffect(() => { if (window.location.hash === NEW_LIST_HASH) window.history.replaceState(null, '', '#/') }, [])

  const history = usePurchaseHistory(userId)
  const shopping = useShoppingLists(userId)
  const { lists, loading } = shopping
  const {
    categories,
    loading: categoriesLoading,
    createCategory,
    updateCategory,
    deleteCategory,
    reorderCategories,
  } = useCategories(userId)
  const {
    catalog: productCatalog,
    loading: productCatalogLoading,
    createEntry: createCatalogEntry,
    updateEntry: updateCatalogEntry,
    deleteEntry: deleteCatalogEntry,
    setEntryImage: setCatalogEntryImage,
    addDefaultProducts,
  } = useProductCatalog(userId)

  const itemMemory = useMemo(
    () => buildItemMemory(lists.map((list) => (list.sharedWithMe ? { ...list, items: withOwnCategories(list, categories) } : list))),
    [lists, categories],
  )
  const catalogMap = useMemo(() => buildCatalogMap(productCatalog), [productCatalog])

  useEffect(
    () =>
      onOutboxError((label) => {
        showToast({ kind: 'error', message: `No se pudo ${label}. El cambio quedó guardado para revisar.` })
      }),
    [],
  )

  const selectedList = route.listId ? (lists.find((list) => list.id === route.listId) ?? null) : null
  const listMissing = route.listId !== null && !selectedList && !loading

  // La lista a la que se acaba de entrar se abre cuando termina de cargar.
  useEffect(() => {
    const listId = joinedListRef.current
    if (!listId || !lists.some((list) => list.id === listId)) return
    joinedListRef.current = null
    openList(listId)
  }, [lists, openList])

  // La lista de la URL ya no existe (se eliminó acá o en otro dispositivo).
  useEffect(() => {
    if (listMissing) closeList()
  }, [listMissing, closeList])

  function handleFinish(list: ShoppingList, currency: string) {
    if (!activeRef.current || getOutboxUser() !== userId || isFinishQueued(list.id)) return
    if (getFailedCount() > 0) { showToast({ kind: 'error', message: 'Revisa los cambios rechazados antes de finalizar la compra.' }); return }
    if (!list.items.some((item) => item.done)) return
    const id = crypto.randomUUID()
    history.addPreview(previewPurchase(list, currency, categories, catalogMap, id))
    shopping.archiveLocally(list.id)
    enqueue(`finalizar la compra «${list.name}»`, { kind: 'rpc', fn: 'finish_purchase', args: {
      p_list_id: list.id, p_purchase_id: id, p_currency: currency, p_expected: purchaseFingerprint(list),
    } })
    setTab('history')
    showToast({ message: 'Compra guardada en este dispositivo. Se confirmará al sincronizar.' })
  }

  async function handleDeletePurchase(purchase: Purchase) {
    const confirmed = await confirmDialog({
      title: `¿Eliminar la compra «${purchase.name}»?`,
      message: 'Se borrará de tu historial para siempre.',
    })
    if (!confirmed || !activeRef.current || getOutboxUser() !== userId) return
    history.deletePurchase(purchase)
  }

  function handleDeleteItem(list: ShoppingList, item: Item) {
    shopping.deleteItem(list.id, item.id)
    showToast({
      message: `«${item.name}» eliminado`,
      actionLabel: 'Deshacer',
      onAction: () => shopping.restoreItems(list.id, [item]),
      onExpire: () => {
        if (item.imageUrl) void deleteItemImage(userId, item.id, item.imageUrl)
      },
    })
  }

  function handleClearCompleted(list: ShoppingList) {
    const removed = shopping.clearCompleted(list.id)
    if (removed.length === 0) return
    showToast({
      message: `${pluralize(removed.length, 'ítem eliminado', 'ítems eliminados')}`,
      actionLabel: 'Deshacer',
      onAction: () => shopping.restoreItems(list.id, removed),
      onExpire: () => {
        for (const item of removed) {
          if (item.imageUrl) void deleteItemImage(userId, item.id, item.imageUrl)
        }
      },
    })
  }

  async function handleLeaveList(list: ShoppingList) {
    const confirmed = await confirmDialog({
      title: `¿Salir de «${list.name}»?`,
      message: 'Dejarás de verla. La lista seguirá existiendo para quien la creó.',
      confirmLabel: 'Salir',
    })
    if (!confirmed) return
    if (route.listId === list.id) closeList()
    shopping.leaveList(list.id)
  }

  async function handleDeleteList(list: ShoppingList) {
    if (list.sharedWithMe) return handleLeaveList(list)
    const confirmed = await confirmDialog({
      title: `¿Eliminar «${list.name}»?`,
      message: [
        list.items.length > 0 && `Se eliminará la lista con ${pluralize(list.items.length, 'ítem', 'ítems')}.`,
        list.memberIds?.length && 'También desaparecerá para las personas con quienes la compartes.',
      ].filter(Boolean).join(' ') || undefined,
    })
    if (!confirmed) return

    if (route.listId === list.id) closeList()
    shopping.deleteList(list.id)
    showToast({
      message: `Lista «${list.name}» eliminada`,
      actionLabel: 'Deshacer',
      onAction: () => shopping.restoreList(list),
      onExpire: () => {
        for (const item of list.items) {
          if (item.imageUrl) void deleteItemImage(userId, item.id, item.imageUrl)
        }
      },
    })
  }

  function handleDuplicateList(list: ShoppingList) {
    shopping.duplicateList(list.id, categories)
    showToast({ kind: 'success', message: `Se creó «${list.name} (copia)»` })
  }

  function handleUseTemplate(list: ShoppingList) {
    const id = shopping.createListFromTemplate(list.id, categories)
    if (id) openList(id)
  }

  function handleToggleTemplate(list: ShoppingList) {
    shopping.toggleTemplate(list.id)
    showToast({
      kind: 'success',
      message: list.isTemplate ? `«${list.name}» ya no es plantilla` : `«${list.name}» guardada como plantilla`,
    })
  }

  async function handleUploadItemImage(listId: string, itemId: string, file: File) {
    const url = await uploadItemImage(userId, itemId, file)
    if (!activeRef.current || getOutboxUser() !== userId || isFinishQueued(listId)) return
    shopping.setItemImage(listId, itemId, url)
    const itemName = lists.find((l) => l.id === listId)?.items.find((i) => i.id === itemId)?.name
    if (itemName) void rememberProductPhoto(itemName, url)
  }

  async function handleUploadCatalogImage(entryId: string, file: File) {
    const url = await uploadCatalogImage(userId, entryId, file)
    setCatalogEntryImage(entryId, url)
  }

  function handleDeleteCatalogEntry(entryId: string) {
    const entry = productCatalog.find((e) => e.id === entryId)
    deleteCatalogEntry(entryId)
    if (entry?.imageUrl) void whenOutboxIdle().then(() => {
      if (getOutboxUser() === userId) return deleteCatalogImage(userId, entryId, entry.imageUrl)
    })
  }

  function handleRemoveCatalogImage(entryId: string) {
    const entry = productCatalog.find((e) => e.id === entryId)
    setCatalogEntryImage(entryId, undefined)
    if (entry?.imageUrl) void whenOutboxIdle().then(() => {
      if (getOutboxUser() === userId) return deleteCatalogImage(userId, entryId, entry.imageUrl)
    })
  }

  async function handleExport() {
    if (backupBusy) return
    setBackupBusy(true)
    setBackupStatus('Preparando respaldo completo…')
    try {
      if (!navigator.onLine) throw new Error('Conéctate a internet para exportar el respaldo completo, incluidas las fotos.')
      if (getPendingCount() > 0) throw new Error('Espera a que se sincronicen tus cambios antes de exportar.')
      if (getFailedCount() > 0) throw new Error('Revisa los cambios rechazados antes de exportar un respaldo completo.')
      const version = getOutboxVersion()
      const [allLists, allCategories, allProducts, photos, allPurchases] = await Promise.all([
        fetchLists(userId), fetchCategories(userId), fetchCatalog(),
        readAllPages<{ name_key: string; image_url: string }>((from, to) => supabase.from('product_photos')
          .select('name_key, image_url').order('id').range(from, to)),
        fetchPurchaseHistory(),
      ])
      if (!allLists || !allCategories || !allProducts || !allPurchases) throw new Error('No se pudieron cargar todos tus datos. Intenta de nuevo.')
      const payload = await embedBackupImages(buildBackup(allLists.filter((list) => !list.sharedWithMe), allCategories, {
        catalog: allProducts, preferences, purchases: allPurchases,
        productPhotos: photos.map((photo) => ({ nameKey: photo.name_key, imageUrl: photo.image_url })),
      }))
      if (version !== getOutboxVersion()) throw new Error('Tus datos cambiaron durante la exportación. Vuelve a exportar.')
      if (!activeRef.current) return
      downloadBackup(payload)
      showToast({ kind: 'success', message: 'Respaldo completo descargado' })
    } catch (err) {
      showToast({ kind: 'error', message: err instanceof Error ? err.message : 'No se pudo exportar el respaldo.' })
    } finally {
      setBackupBusy(false)
      setBackupStatus('')
    }
  }

  async function handleImport(file: File) {
    if (backupBusy) return
    setBackupBusy(true)
    setBackupStatus('Preparando importación…')
    try {
      if (file.size > MAX_BACKUP_BYTES) throw new Error('El respaldo supera el límite de 25 MB.')
      let payload = parseBackup(await file.text())
      const confirmed = await confirmDialog({
        title: '¿Importar respaldo?',
        message: 'Se agregarán las listas, el historial y los productos y categorías que falten. Los existentes con el mismo nombre se conservarán. Se aplicarán el tema y la moneda del respaldo, si los incluye.',
        confirmLabel: 'Importar',
        danger: false,
      })
      if (!confirmed) return
      if (Object.keys(payload.images ?? {}).length > 0) {
        if (!navigator.onLine) throw new Error('Necesitas conexión para restaurar las fotos del respaldo.')
        setBackupStatus('Restaurando fotos…')
        payload = await restoreBackupImages(payload, userId)
      }
      if (!activeRef.current) return
      const restoredCategories = [...categories]
      const categoryNames = new Set(categories.map((entry) => normalizeProductName(entry.name)))
      let nextPosition = Math.max(-1, ...categories.map((entry) => entry.position)) + 1
      for (const entry of payload.categories ?? []) {
        const key = normalizeProductName(entry.name)
        if (categoryNames.has(key)) continue
        restoredCategories.push(createCategory(entry.name, entry.icon, nextPosition++))
        categoryNames.add(key)
      }
      const productNames = new Set(productCatalog.map((entry) => normalizeProductName(entry.name)))
      for (const entry of payload.catalog ?? []) {
        const key = normalizeProductName(entry.name)
        if (productNames.has(key)) continue
        createCatalogEntry(entry.name, entry.iconKey, entry.imageUrl)
        productNames.add(key)
      }
      for (const photo of payload.productPhotos ?? []) {
        enqueue('restaurar la foto recordada', { kind: 'upsert', table: 'product_photos',
          values: { name_key: photo.nameKey, image_url: photo.imageUrl }, onConflict: 'user_id,name_key' })
      }
      const count = shopping.importBackup(payload, restoredCategories)
      history.importPurchases(payload.purchases ?? [])
      if (payload.preferences) {
        setTheme(payload.preferences.theme)
        if (CURRENCIES.some((entry) => entry.code === payload.preferences!.currency)) setCurrency(payload.preferences.currency)
      }
      showToast({ kind: 'success', message: `Respaldo agregado: ${pluralize(count, 'lista', 'listas')} y ${(payload.purchases ?? []).length} compras del historial. Los cambios pendientes se sincronizarán.` })
      setTab('lists')
    } catch (err) {
      showToast({
        kind: 'error',
        message: err instanceof Error ? err.message : 'No se pudo importar el archivo.',
      })
    } finally {
      setBackupBusy(false)
      setBackupStatus('')
    }
  }

  async function handleSignOut() {
    const pending = getPendingCount() + getFailedCount()
    const confirmed = await confirmDialog({
      title: '¿Cerrar sesión?',
      message:
        pending > 0
          ? `Tienes ${pluralize(pending, 'cambio', 'cambios')} sin sincronizar. Se conservarán en este dispositivo para cuando vuelvas a entrar en esta misma cuenta.`
          : 'Tus listas quedan guardadas en tu cuenta.',
      confirmLabel: 'Cerrar sesión',
      danger: false,
    })
    if (!confirmed) return
    if (!activeRef.current || getOutboxUser() !== userId) return
    if (!saveOutbox()) {
      showToast({ kind: 'error', message: 'No se pudieron guardar tus cambios en este dispositivo. Mantén la sesión abierta hasta sincronizar.' })
      return
    }
    const keepCache = getPendingCount() + getFailedCount() > 0
    setTab('lists')
    const { error } = await supabase.auth.signOut()
    if (error) { showToast({ kind: 'error', message: 'No se pudo cerrar sesión. Intenta de nuevo.' }); return }
    if (!keepCache) await clearCache(userId)
  }

  async function handleDeleteAccount() {
    try {
      await deleteAccount(userId)
    } catch (err) {
      showToast({ kind: 'error', message: err instanceof Error ? err.message : 'No se pudo eliminar la cuenta.' })
      return
    }
    // La cuenta ya no existe: no queda nada que sincronizar ni conservar acá.
    clearOutbox(userId)
    await supabase.auth.signOut({ scope: 'local' })
    await clearCache(userId)
  }

  function closeShared() {
    clearSharedText()
    setShared([])
  }

  function handleImportShared(listId?: string) {
    const target = listId ?? shopping.createList('Lista compartida', preferences.currency)
    // La lista recién creada todavía no está en `lists`: se abre igual por su id.
    const added = shopping.addItems(target, shared)
    closeShared()
    showToast({ kind: 'success', message: added > 0 ? `Se agregaron ${pluralize(added, 'ítem', 'ítems')}` : 'Esos ítems ya estaban en la lista' })
    openList(target)
  }

  function closeInvite() {
    clearInvite()
    setInvite(null)
  }

  function handleJoined(listId: string) {
    closeInvite()
    joinedListRef.current = listId
    showToast({ kind: 'success', message: 'Ya tienes acceso a la lista' })
    void shopping.refresh()
  }

  const inviteSheet = invite && <Suspense fallback={<ScreenLoading />}>
    <JoinListSheet key={invite} token={invite} suggestedName={user.email?.split('@')[0] ?? ''} onJoined={handleJoined} onClose={closeInvite} />
  </Suspense>

  const sharedSheet = shared.length > 0 && !loading && <Suspense fallback={<ScreenLoading />}>
    <ImportItemsSheet names={shared.map((item) => item.name)} lists={lists} onImport={handleImportShared} onClose={closeShared} />
  </Suspense>

  const recovery = reviewingSync && <Suspense fallback={<ScreenLoading />}>
    <SyncRecoverySheet onClose={() => setReviewingSync(false)} />
  </Suspense>

  if (route.listId) {
    return (
      <>
        <SyncBanner onReview={() => setReviewingSync(true)} />
        {recovery}
        {inviteSheet}
        <Suspense fallback={<ScreenLoading />}>
        {selectedList ? (
          <ListDetail
            key={selectedList.id}
            list={selectedList}
            purchases={history.purchases}
            categories={selectedList.sharedCategories ?? categories}
            itemMemory={selectedList.sharedWithMe ? memoryForSharedList(itemMemory, categories, selectedList) : itemMemory}
            productCatalog={catalogMap}
            onBack={closeList}
            onAddItem={(input) => shopping.addItem(selectedList.id, input)}
            onUpdateItem={(itemId, input) => shopping.updateItem(selectedList.id, itemId, input)}
            onToggleItem={(itemId) => shopping.toggleItem(selectedList.id, itemId)}
            onDeleteItem={(item) => handleDeleteItem(selectedList, item)}
            onReorderItems={(orderedItemIds) => shopping.reorderItems(selectedList.id, orderedItemIds)}
            onUploadItemImage={(itemId, file) => handleUploadItemImage(selectedList.id, itemId, file)}
            onRemoveItemImage={(itemId) => shopping.setItemImage(selectedList.id, itemId, undefined)}
            onChooseItemIcon={(itemId, iconKey) => shopping.setItemIcon(selectedList.id, itemId, iconKey)}
            onClearCompleted={() => handleClearCompleted(selectedList)}
            onUncheckAll={() => shopping.uncheckAll(selectedList.id)}
            onRename={(name) => shopping.updateListName(selectedList.id, name)}
            onFinish={(currency) => handleFinish(selectedList, currency)}
            onSetCurrency={(currency) => shopping.setListCurrency(selectedList.id, currency)}
            onSetBudget={(budget, currency) => shopping.setListBudget(selectedList.id, budget, currency)}
            onDuplicate={() => handleDuplicateList(selectedList)}
            onToggleTemplate={() => handleToggleTemplate(selectedList)}
            onUseTemplate={() => handleUseTemplate(selectedList)}
            onDeleteList={() => void handleDeleteList(selectedList)}
            onSharingChanged={() => void shopping.refresh()}
          />
        ) : (
          <div className="page">
            <SkeletonList count={5} />
          </div>
        )}
        </Suspense>
        <ToastHost aboveTabs={false} />
      </>
    )
  }

  return (
    <>
      <SyncBanner onReview={() => setReviewingSync(true)} />
      {recovery}
      {inviteSheet}
      {sharedSheet}
      <div className={styles.tabContent}>
        <Suspense fallback={<ScreenLoading />}>
        {route.tab === 'lists' ? (
          <Home
            startCreating={startCreating}
            lists={lists}
            loading={loading}
            productCatalog={catalogMap}
            onCreateList={(name) => openList(shopping.createList(name, preferences.currency))}
            onSelectList={openList}
            onRenameList={shopping.updateListName}
            onDuplicateList={handleDuplicateList}
            onDeleteList={(list) => void handleDeleteList(list)}
            onToggleTemplate={handleToggleTemplate}
            onUseTemplate={handleUseTemplate}
          />
        ) : route.tab === 'history' ? (
          <History purchases={history.purchases} loading={history.loading} onRepeat={(purchase) => openList(shopping.repeatPurchase(purchase, categories))} onDelete={(purchase) => void handleDeletePurchase(purchase)} />
        ) : route.tab === 'categories' ? (
          <Categories
            categories={categories}
            lists={lists}
            loading={categoriesLoading}
            onCreate={createCategory}
            onUpdate={updateCategory}
            onDelete={deleteCategory}
            onReorder={reorderCategories}
          />
        ) : route.tab === 'products' ? (
          <Products
            catalog={productCatalog}
            loading={productCatalogLoading}
            onCreate={createCatalogEntry}
            onUpdate={updateCatalogEntry}
            onDelete={handleDeleteCatalogEntry}
            onUploadImage={handleUploadCatalogImage}
            onRemoveImage={handleRemoveCatalogImage}
            onAddDefaults={addDefaultProducts}
          />
        ) : (
          <Settings
            userId={userId}
            email={user.email}
            onExport={() => void handleExport()}
            backupBusy={backupBusy}
            backupStatus={backupStatus}
            onImport={(file) => void handleImport(file)}
            onSignOut={() => void handleSignOut()}
            onDeleteAccount={handleDeleteAccount}
            onReviewSync={() => setReviewingSync(true)}
          />
        )}
        </Suspense>
      </div>

      <TabBar active={route.tab} onChange={setTab} />
      <ToastHost aboveTabs />
    </>
  )
}
