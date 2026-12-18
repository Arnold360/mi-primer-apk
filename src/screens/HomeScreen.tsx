// src/screens/HomeScreen.tsx
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, TouchableOpacity, Pressable } from 'react-native';
import { db, auth } from '../firebaseConfig';
import {
  collection,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc
} from 'firebase/firestore';
import { Feather } from '@expo/vector-icons';
import { signOut } from 'firebase/auth';

interface Producto {
  id: string;
  nombre: string;
  precio: number;
  categoria: string;
  actualizadoEn: number;
}

interface ProductoPapelera extends Producto {
  eliminadoEn: number;
}

type CriterioOrden = 'nombre' | 'recientes';

export default function HomeScreen() {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [papelera, setPapelera] = useState<ProductoPapelera[]>([]);
  const [verPapelera, setVerPapelera] = useState(false);

  const [cargando, setCargando] = useState(true);
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [nuevoPrecio, setNuevoPrecio] = useState('');
  const [nuevaCategoria, setNuevaCategoria] = useState<string>('Abarrotes');
  const [busqueda, setBusqueda] = useState('');

  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState<string>('Todos');
  const [ordenarPor, setOrdenarPor] = useState<CriterioOrden>('nombre');
  const [idConfirmandoBorrado, setIdConfirmandoBorrado] = useState<string | null>(null);
  const [idConfirmandoDefinitivo, setIdConfirmandoDefinitivo] = useState<string | null>(null);

  const [nombreBodega, setNombreBodega] = useState('Mi Bodega Pro');
  const [editandoNombre, setEditandoNombre] = useState(false);
  const [inputNombreTemp, setInputNombreTemp] = useState('');
  const [mostrarSecciones, setMostrarSecciones] = useState(false);

  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [editNombre, setEditNombre] = useState('');
  const [editCategoria, setEditCategoria] = useState('');
  const [editPrecio, setEditPrecio] = useState('');

  useEffect(() => {
    const unsubscribeProductos = onSnapshot(collection(db, 'productos'), (snapshot) => {
      const listaProductos = snapshot.docs.map(docSnap => ({
        id: docSnap.id,
        ...docSnap.data()
      })) as Producto[];
      setProductos(listaProductos);
      setCargando(false);
    }, (error) => {
      console.error("Error al sincronizar productos: ", error);
      setCargando(false);
    });

    const unsubscribePapelera = onSnapshot(collection(db, 'papelera'), (snapshot) => {
      const listaPapelera = snapshot.docs.map(docSnap => ({
        id: docSnap.id,
        ...docSnap.data()
      })) as ProductoPapelera[];
      listaPapelera.sort((a, b) => (b.eliminadoEn || 0) - (a.eliminadoEn || 0));
      setPapelera(listaPapelera);
    }, (error) => {
      console.error("Error al sincronizar papelera: ", error);
    });

    return () => {
      unsubscribeProductos();
      unsubscribePapelera();
    };
  }, []);

  const categoriasDinamicas = ['Todos', ...Array.from(new Set(productos.map(p => p.categoria))).filter(Boolean)];

  const handleAgregarProducto = async () => {
    if (!nuevoNombre.trim() || !nuevoPrecio.trim()) {
      alert('Por favor ingresa el nombre y el precio.');
      return;
    }

    const precioNum = parseFloat(nuevoPrecio);
    if (isNaN(precioNum)) {
      alert('El precio debe ser un número válido.');
      return;
    }

    try {
      await addDoc(collection(db, 'productos'), {
        nombre: nuevoNombre.trim(),
        precio: precioNum,
        categoria: nuevaCategoria.trim() || 'General',
        actualizadoEn: Date.now()
      });

      setNuevoNombre('');
      setNuevoPrecio('');
      setNuevaCategoria('Abarrotes');
    } catch (error) {
      console.error("Error al guardar en Firebase: ", error);
      alert('No se pudo guardar el producto.');
    }
  };

  const cambiarPrecio = async (id: string, nuevoPrecioStr: string) => {
    const nuevoPrecio = parseFloat(nuevoPrecioStr);
    if (isNaN(nuevoPrecio)) return;

    try {
      const productoRef = doc(db, 'productos', id);
      await updateDoc(productoRef, {
        precio: nuevoPrecio,
        actualizadoEn: Date.now()
      });
    } catch (error) {
      console.error("Error al actualizar el precio: ", error);
    }
  };

  const intentarEliminar = async (item: Producto) => {
    if (idConfirmandoBorrado !== item.id) {
      setIdConfirmandoBorrado(item.id);
      setTimeout(() => setIdConfirmandoBorrado(null), 4000);
      return;
    }

    try {
      await addDoc(collection(db, 'papelera'), {
        nombre: item.nombre,
        precio: item.precio,
        categoria: item.categoria,
        actualizadoEn: item.actualizadoEn || Date.now(),
        eliminadoEn: Date.now()
      });
      await deleteDoc(doc(db, 'productos', item.id));
      setIdConfirmandoBorrado(null);
    } catch (error) {
      console.error("Error al mover a papelera: ", error);
      alert('No se pudo mover el producto a la papelera.');
    }
  };

  const restaurarProducto = async (item: ProductoPapelera) => {
    try {
      await addDoc(collection(db, 'productos'), {
        nombre: item.nombre,
        precio: item.precio,
        categoria: item.categoria,
        actualizadoEn: Date.now()
      });
      await deleteDoc(doc(db, 'papelera', item.id));
    } catch (error) {
      console.error("Error al restaurar producto: ", error);
      alert('No se pudo restaurar el producto.');
    }
  };

  const eliminarDefinitivamente = async (id: string) => {
    if (idConfirmandoDefinitivo !== id) {
      setIdConfirmandoDefinitivo(id);
      setTimeout(() => setIdConfirmandoDefinitivo(null), 4000);
      return;
    }

    try {
      await deleteDoc(doc(db, 'papelera', id));
      setIdConfirmandoDefinitivo(null);
    } catch (error) {
      console.error("Error al eliminar definitivamente: ", error);
      alert('No se pudo eliminar el producto.');
    }
  };

  const guardarNombreBodega = () => {
    if (inputNombreTemp.trim()) {
      setNombreBodega(inputNombreTemp.trim());
    }
    setEditandoNombre(false);
  };

  const productosFiltrados = productos
    .filter(item => {
      const coincideBusqueda = item.nombre.toLowerCase().includes(busqueda.toLowerCase());
      const coincideCategoria = categoriaSeleccionada === 'Todos' || item.categoria === categoriaSeleccionada;
      return coincideBusqueda && coincideCategoria;
    })
    .sort((a, b) => {
      if (ordenarPor === 'recientes') return b.actualizadoEn - a.actualizadoEn;
      return a.nombre.localeCompare(b.nombre);
    });

  const iniciarEdicion = (item: Producto) => {
    setEditandoId(item.id);
    setEditNombre(item.nombre);
    setEditCategoria(item.categoria);
    setEditPrecio(String(item.precio));
  };

  const cancelarEdicion = () => {
    setEditandoId(null);
    setEditNombre('');
    setEditCategoria('');
    setEditPrecio('');
  };

  const guardarEdicionProducto = async (id: string) => {
    const nombreLimpio = editNombre.trim();
    const categoriaLimpia = editCategoria.trim() || 'General';
    const precioNumero = parseFloat(editPrecio.replace(',', '.'));

    if (!nombreLimpio) return;
    if (isNaN(precioNumero) || precioNumero < 0) return;

    try {
      const refDoc = doc(db, 'productos', id);
      await updateDoc(refDoc, {
        nombre: nombreLimpio,
        categoria: categoriaLimpia,
        precio: precioNumero,
        actualizadoEn: Date.now(),
      });
      cancelarEdicion();
    } catch (error) {
      console.error('Error al actualizar producto:', error);
    }
  };

  return (
    <ScrollView style={styles.contenedor} keyboardShouldPersistTaps="handled">
      <Pressable
        style={{ flex: 1 }}
        onPress={() => {
          setIdConfirmandoBorrado(null);
          setIdConfirmandoDefinitivo(null);
        }}
      >
        <View style={styles.barraSuperiorAuth}>
          <Text style={styles.textoUsuario} numberOfLines={1}>
            {auth.currentUser?.email ?? 'Sesión activa'}
          </Text>
          <TouchableOpacity
            style={styles.botonSalir}
            onPress={() => {
              setIdConfirmandoBorrado(null);
              setIdConfirmandoDefinitivo(null);
              signOut(auth);
            }}
          >
            <Feather name="log-out" size={14} color="#DC2626" />
            <Text style={styles.textoSalir}>Salir</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.cajaHeader}>
          {!editandoNombre ? (
            <Pressable onLongPress={() => { setInputNombreTemp(nombreBodega); setEditandoNombre(true); }} style={{ width: '100%', alignItems: 'center' }}>
              <Text style={styles.tituloHeader} numberOfLines={1}>🏪 {nombreBodega}</Text>
            </Pressable>
          ) : (
            <View style={styles.cajaEditarNombre}>
              <TextInput
                style={styles.inputNombreHeader}
                value={inputNombreTemp}
                onChangeText={setInputNombreTemp}
                placeholder="Nombre de tu bodega"
                placeholderTextColor="#999"
                autoFocus
              />
              <View style={styles.filaAccionsNombre}>
                <TouchableOpacity style={styles.botonGuardarNombre} onPress={guardarNombreBodega}>
                  <Text style={styles.textoAccionNombre}>Guardar</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.botonCancelarNombre} onPress={() => setEditandoNombre(false)}>
                  <Text style={styles.textoAccionCancelar}>Cancelar</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>

        <View style={styles.filaToggleSecciones}>
          <TouchableOpacity
            onPress={() => {
              const siguienteEstado = !mostrarSecciones;
              setMostrarSecciones(siguienteEstado);
              if (!siguienteEstado) {
                setVerPapelera(false);
              }
            }}
          >
            <Text style={styles.textoToggleSecciones}>
              {mostrarSecciones ? 'Ocultar secciones' : `Secciones (${papelera.length} en papelera)`}
            </Text>
          </TouchableOpacity>
        </View>

        {mostrarSecciones && (
          <View style={styles.filaSwitchVista}>
            <TouchableOpacity
              style={[styles.botonVista, !verPapelera && styles.botonVistaActiva]}
              onPress={() => setVerPapelera(false)}
            >
              <Text style={[styles.textoVista, !verPapelera && styles.textoVistaActiva]}>
                📦 Inventario ({productos.length})
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.botonVista, verPapelera && styles.botonVistaPapeleraActiva]}
              onPress={() => setVerPapelera(true)}
            >
              <Text style={[styles.textoVista, verPapelera && styles.textoVistaActiva]}>
                🗑️ Papelera ({papelera.length})
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {!verPapelera ? (
          <>
            <View style={styles.cajaFormulario}>
              <View style={styles.filaTituloConBoton}>
                <Text style={styles.tituloFormulario}>Nuevo Producto</Text>
              </View>

              <TextInput
                style={[styles.inputForm, { marginTop: 8 }]}
                placeholder="Nombre del producto"
                placeholderTextColor="#999"
                value={nuevoNombre}
                onChangeText={setNuevoNombre}
              />
              <View style={styles.filaForm}>
                <TextInput
                  style={[styles.inputForm, { flex: 1, marginRight: 8, marginBottom: 0 }]}
                  placeholder="Precio"
                  placeholderTextColor="#999"
                  keyboardType="numeric"
                  value={nuevoPrecio}
                  onChangeText={setNuevoPrecio}
                />
                <TouchableOpacity style={styles.botonGuardar} onPress={handleAgregarProducto}>
                  <Text style={styles.textoBoton}>+ Guardar</Text>
                </TouchableOpacity>
              </View>

              <Text style={[styles.labelPanelCat, { marginTop: 10 }]}>Categoría:</Text>
              <TextInput
                style={[styles.inputForm, { marginTop: 4 }]}
                placeholder="Ej. Abarrotes, Bebidas"
                placeholderTextColor="#999"
                value={nuevaCategoria}
                onChangeText={setNuevaCategoria}
              />
            </View>

            <View style={styles.seccionFiltros}>
              <TextInput
                style={styles.barraBusqueda}
                placeholder="🔍 Buscar producto..."
                placeholderTextColor="#777"
                value={busqueda}
                onChangeText={setBusqueda}
              />

              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.carruselCategorias}>
                {categoriasDinamicas.map(cat => (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.pestañaCat, categoriaSeleccionada === cat && styles.pestañaCatActiva]}
                    onPress={() => setCategoriaSeleccionada(cat)}
                  >
                    <Text style={[styles.textoPestaña, categoriaSeleccionada === cat && styles.textoPestañaActiva]}>{cat}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <View style={styles.filaOrdenamiento}>
                <Text style={styles.labelOrden}>Orden:</Text>
                <TouchableOpacity style={[styles.botonOrden, ordenarPor === 'nombre' && styles.botonOrdenActivo]} onPress={() => setOrdenarPor('nombre')}>
                  <Text style={[styles.textoOrden, ordenarPor === 'nombre' && styles.textoOrdenActivo]}>🔤 A-Z</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.botonOrden, ordenarPor === 'recientes' && styles.botonOrdenActivo]} onPress={() => setOrdenarPor('recientes')}>
                  <Text style={[styles.textoOrden, ordenarPor === 'recientes' && styles.textoOrdenActivo]}>⏱️ Recientes</Text>
                </TouchableOpacity>
              </View>
            </View>

            <Text style={styles.subtituloSeccion}>Productos en vista ({productosFiltrados.length})</Text>
            {cargando ? (
              <Text style={styles.textoVacio}>Sincronizando con la nube...</Text>
            ) : (
              productosFiltrados.map((item) => {
                const esReciente = (Date.now() - item.actualizadoEn) < 12000;
                const esBorrando = idConfirmandoBorrado === item.id;
                return (
                  <View key={item.id} style={[styles.tarjetaProducto, esReciente && styles.tarjetaResaltada]}>
                    {editandoId === item.id ? (
                      <View style={styles.cajaEdicion}>
                        <TextInput
                          style={styles.inputEdicion}
                          value={editNombre}
                          onChangeText={setEditNombre}
                          placeholder="Nombre del producto"
                          placeholderTextColor="#999"
                        />
                        <TextInput
                          style={styles.inputEdicion}
                          value={editCategoria}
                          onChangeText={setEditCategoria}
                          placeholder="Categoría"
                          placeholderTextColor="#999"
                        />
                        <TextInput
                          style={styles.inputEdicion}
                          value={editPrecio}
                          onChangeText={setEditPrecio}
                          placeholder="Precio (ej. 3.50)"
                          placeholderTextColor="#999"
                          keyboardType="decimal-pad"
                        />
                        <View style={styles.filaBotonesEdicion}>
                          <TouchableOpacity
                            style={styles.botonGuardarEdicion}
                            onPress={() => guardarEdicionProducto(item.id)}
                          >
                            <Text style={styles.textoBotonEdicion}>Guardar</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={styles.botonCancelarEdicion}
                            onPress={cancelarEdicion}
                          >
                            <Text style={styles.textoBotonCancelar}>Cancelar</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    ) : (
                      <>
                        <View style={styles.infoProducto}>
                          <View style={styles.filaNombre}>
                            <Text style={styles.nombreProducto}>{item.nombre}</Text>
                            {esReciente && <Text style={styles.badgeModificado}>¡Ok!</Text>}
                          </View>
                          <Text style={styles.tagCategoria}>{item.categoria}</Text>
                          <Text style={styles.textoPrecio}>S/. {item.precio.toFixed(2)}</Text>
                        </View>
                        <View style={styles.accionesProducto}>
                          <TouchableOpacity
                            style={styles.botonEditar}
                            onPress={() => iniciarEdicion(item)}
                          >
                            <Feather name="sliders" size={15} color="#64748B" />
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={[styles.botonEliminar, esBorrando && styles.botonEliminarAlerta]}
                            onPress={() => intentarEliminar(item)}
                          >
                            <Text style={[styles.textoEliminar, esBorrando && styles.textoEliminarAlerta]}>
                              {esBorrando ? '¿Borrar?' : '🗑️'}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      </>
                    )}
                  </View>
                );
              })
            )}
            {!cargando && productosFiltrados.length === 0 && <Text style={styles.textoVacio}>No hay productos.</Text>}
          </>
        ) : (
          <View>
            <Text style={styles.subtituloSeccion}>
              Papelera temporal ({papelera.length}) — Puedes restaurar si borraste por error
            </Text>
            {papelera.map((item) => {
              const esDefinitivo = idConfirmandoDefinitivo === item.id;
              return (
                <View key={item.id} style={styles.tarjetaProducto}>
                  <View style={styles.infoProducto}>
                    <View style={styles.filaNombre}>
                      <Text style={styles.nombreProducto}>{item.nombre}</Text>
                    </View>
                    <Text style={styles.tagCategoria}>{item.categoria}</Text>
                    <Text style={styles.textoPrecio}>S/. {item.precio.toFixed(2)}</Text>
                  </View>
                  <View style={styles.accionesProducto}>
                    <TouchableOpacity style={styles.botonRestaurar} onPress={() => restaurarProducto(item)}>
                      <Text style={styles.textoRestaurar}>♻️ Restaurar</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.botonEliminar, esDefinitivo && styles.botonEliminarAlerta]}
                      onPress={() => eliminarDefinitivamente(item.id)}
                    >
                      <Text style={[styles.textoEliminar, esDefinitivo && styles.textoEliminarAlerta]}>
                        {esDefinitivo ? '¿Fijo?' : '❌'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
            {papelera.length === 0 && (
              <Text style={styles.textoVacio}>La papelera está vacía.</Text>
            )}
          </View>
        )}

        <View style={{ height: 40 }} />
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenedor: { paddingHorizontal: 15, backgroundColor: '#F5F7FA' },
  barraSuperiorAuth: {
    marginTop: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  textoUsuario: {
    flex: 1,
    fontSize: 12,
    color: '#64748B',
  },
  botonSalir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  textoSalir: {
    fontSize: 12,
    fontWeight: '700',
    color: '#DC2626',
  },
  cajaHeader: { marginTop: 10, marginBottom: 10, backgroundColor: '#FFFFFF', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', alignItems: 'center' },
  tituloHeader: { fontSize: 20, fontWeight: 'bold', color: '#1A1C1E', textAlign: 'center' },
  cajaEditarNombre: { width: '100%', gap: 8 },
  inputNombreHeader: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: '#F8FAFC', color: '#333', fontSize: 15 },
  filaAccionsNombre: { flexDirection: 'row', gap: 8 },
  botonGuardarNombre: { backgroundColor: '#0284C7', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 6, flex: 1, alignItems: 'center' },
  textoAccionNombre: { color: '#FFF', fontWeight: 'bold', fontSize: 13 },
  botonCancelarNombre: { backgroundColor: '#F1F5F9', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 6, borderWidth: 1, borderColor: '#CBD5E1', alignItems: 'center' },
  textoAccionCancelar: { color: '#475569', fontSize: 13, fontWeight: '600' },
  filaSwitchVista: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  botonVista: { flex: 1, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 10, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#CBD5E1', alignItems: 'center' },
  botonVistaActiva: { backgroundColor: '#0284C7', borderColor: '#0284C7' },
  botonVistaPapeleraActiva: { backgroundColor: '#B45309', borderColor: '#B45309' },
  textoVista: { fontSize: 13, fontWeight: '700', color: '#475569' },
  textoVistaActiva: { color: '#FFFFFF' },
  subtituloSeccion: { fontSize: 14, fontWeight: '700', color: '#64748B', marginBottom: 10, marginTop: 5 },
  cajaFormulario: { backgroundColor: '#FFFFFF', padding: 12, borderRadius: 12, marginBottom: 15, borderWidth: 1, borderColor: '#E2E8F0' },
  filaTituloConBoton: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  tituloFormulario: { fontSize: 13, fontWeight: '700', color: '#475569' },
  labelPanelCat: { fontSize: 11, fontWeight: '600', color: '#64748B', marginBottom: 4 },
  inputForm: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: '#F8FAFC', color: '#333', fontSize: 14 },
  filaForm: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  botonGuardar: { backgroundColor: '#0284C7', paddingVertical: 8, paddingHorizontal: 15, borderRadius: 8 },
  textoBoton: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 14 },
  seccionFiltros: { backgroundColor: '#FFFFFF', padding: 12, borderRadius: 12, marginBottom: 15, borderWidth: 1, borderColor: '#E2E8F0' },
  barraBusqueda: { backgroundColor: '#F8FAFC', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, fontSize: 15, borderWidth: 1, borderColor: '#E2E8F0', color: '#333', marginBottom: 10 },
  carruselCategorias: { flexDirection: 'row', marginBottom: 10 },
  pestañaCat: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 15, backgroundColor: '#F1F5F9', marginRight: 8 },
  pestañaCatActiva: { backgroundColor: '#1E293B' },
  textoPestaña: { fontSize: 13, color: '#475569' },
  textoPestañaActiva: { color: '#FFFFFF', fontWeight: '700' },
  filaOrdenamiento: { flexDirection: 'row', alignItems: 'center', marginTop: 5, gap: 6 },
  labelOrden: { fontSize: 12, color: '#64748B', fontWeight: '600' },
  botonOrden: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0' },
  botonOrdenActivo: { backgroundColor: '#E0F2FE', borderColor: '#bae6fd' },
  textoOrden: { fontSize: 12, color: '#64748B' },
  textoOrdenActivo: { color: '#0369a1', fontWeight: '600' },
  tarjetaProducto: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 12, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0' },
  tarjetaResaltada: { borderColor: '#34D399', backgroundColor: '#F0FDF4', borderWidth: 1.5 },
  infoProducto: { flex: 1, paddingRight: 8 },
  filaNombre: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  nombreProducto: { fontSize: 15, fontWeight: '600', color: '#1A1C1E', flexShrink: 1 },
  badgeModificado: { fontSize: 10, color: '#059669', backgroundColor: '#D1FAE5', paddingHorizontal: 5, paddingVertical: 2, borderRadius: 4, overflow: 'hidden', fontWeight: '700' },
  tagCategoria: { fontSize: 11, color: '#64748B', marginTop: 2 },
  textoPrecio: { fontSize: 15, fontWeight: 'bold', color: '#059669', marginTop: 3 },
  accionesProducto: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  inputCorto: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, paddingHorizontal: 6, paddingVertical: 4, backgroundColor: '#F8FAFC', width: 60, fontSize: 12, color: '#333', textAlign: 'center' },
  botonRestaurar: { paddingHorizontal: 8, paddingVertical: 6, backgroundColor: '#ECFDF5', borderRadius: 8, borderWidth: 1, borderColor: '#A7F3D0' },
  textoRestaurar: { fontSize: 12, fontWeight: '700', color: '#047857' },
  botonEliminar: { paddingHorizontal: 8, paddingVertical: 6, backgroundColor: '#FEF2F2', borderRadius: 8, borderWidth: 1, borderColor: '#FEE2E2', minWidth: 35, alignItems: 'center' },
  botonEliminarAlerta: { backgroundColor: '#DC2626', borderColor: '#DC2626' },
  textoEliminar: { fontSize: 14 },
  textoEliminarAlerta: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  textoVacio: { textAlign: 'center', color: '#64748B', marginTop: 15, fontSize: 14 },
  filaToggleSecciones: { flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 6 },
  textoToggleSecciones: { fontSize: 12, color: '#94A3B8', fontWeight: '500' },
  cajaEdicion: { flex: 1, gap: 8 },
  inputEdicion: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, fontSize: 14, backgroundColor: '#FFFFFF', color: '#1A1C1E' },
  filaBotonesEdicion: { flexDirection: 'row', gap: 8, marginTop: 4 },
  botonGuardarEdicion: { backgroundColor: '#16A34A', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8 },
  botonCancelarEdicion: { backgroundColor: '#E2E8F0', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8 },
  textoBotonEdicion: { color: '#FFFFFF', fontWeight: '600', fontSize: 13 },
  textoBotonCancelar: { color: '#334155', fontWeight: '600', fontSize: 13 },
  botonEditar: { paddingHorizontal: 8, paddingVertical: 6, backgroundColor: '#EFF6FF', borderRadius: 8, borderWidth: 1, borderColor: '#BFDBFE' },
  textoEditar: { fontSize: 14 },
});
