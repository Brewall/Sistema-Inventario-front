import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatCardModule } from '@angular/material/card';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AuthService } from '../../core/services/auth.service';
import { CreateOrderRequest, Order, OrderItem, OrderService } from '../../core/services/order.service';
import { Product, ProductService } from '../../core/services/product.service';

@Component({
  selector: 'app-orders',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatTableModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatSelectModule,
    MatCardModule,
    MatSnackBarModule,
    MatTooltipModule
  ],
  templateUrl: './orders.html',
  styleUrl: './orders.css'
})
export class Orders implements OnInit {
  private fb = inject(FormBuilder);
  private orderService = inject(OrderService);
  private authService = inject(AuthService);
  private productService = inject(ProductService);
  private snackBar = inject(MatSnackBar);

  orders = signal<Order[]>([]);
  products = signal<Product[]>([]);
  pendingItems = signal<OrderItem[]>([]);
  selectedOrder = signal<Order | null>(null);
  isLoading = signal(false);
  isSubmitting = signal(false);
  isLoadingProducts = signal(false);
  showForm = signal(false);

  orderForm: FormGroup = this.fb.group({
    usuarioId: [{ value: null, disabled: true }, [Validators.required, Validators.min(1)]],
    productoId: [null, [Validators.required, Validators.min(1)]],
    cantidad: [1, [Validators.required, Validators.min(1)]]
  });

  displayedColumns: string[] = ['id', 'usuarioId', 'fecha', 'total', 'estado', 'acciones'];

  ngOnInit(): void {
    if (!this.canManage()) {
      this.displayedColumns = ['id', 'usuarioId', 'fecha', 'total', 'estado', 'acciones'];
    }
    this.loadOrders();
  }

  loadOrders(): void {
    const currentUserId = this.authService.getUserId();
    const currentRole = this.authService.getRole();

    if (!currentUserId) {
      this.showSnackBar('No se pudo identificar al usuario autenticado.', 'snackbar-error');
      return;
    }

    this.isLoading.set(true);
    const request$ = currentRole === 'ADMIN'
      ? this.orderService.getOrders()
      : this.orderService.getOrdersByUserId(currentUserId);

    request$.subscribe({
      next: (response) => {
        this.orders.set(response?.content ?? []);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.showSnackBar('Error al cargar los pedidos.', 'snackbar-error');
      }
    });
  }

  openCreateForm(): void {
    const currentUserId = this.authService.getUserId();
    if (!currentUserId) {
      this.showSnackBar('No se pudo identificar al usuario autenticado.', 'snackbar-error');
      return;
    }

    this.orderForm.reset({
      usuarioId: currentUserId,
      productoId: null,
      cantidad: 1
    });
    this.pendingItems.set([]);
    this.orderForm.get('usuarioId')?.disable();
    this.selectedOrder.set(null);
    this.showForm.set(true);
    this.loadProducts();
  }

  closeForm(): void {
    this.showForm.set(false);
    this.pendingItems.set([]);
    this.orderForm.reset();
  }

  showOrderDetails(order: Order): void {
    this.selectedOrder.set(order);
  }

  closeOrderDetails(): void {
    this.selectedOrder.set(null);
  }

  protected calculateItemSubtotal(item: { cantidad: number; precioUnitario?: number; subtotal?: number }): number {
    if (item.subtotal != null) {
      return item.subtotal;
    }

    return (item.precioUnitario ?? 0) * item.cantidad;
  }

  loadProducts(): void {
    this.isLoadingProducts.set(true);
    this.productService.getProducts().subscribe({
      next: (response) => {
        this.products.set(response?.content ?? []);
        this.isLoadingProducts.set(false);
      },
      error: () => {
        this.isLoadingProducts.set(false);
        this.showSnackBar('Error al cargar los productos.', 'snackbar-error');
      }
    });
  }

  addItemToOrder(): void {
    const productoId = Number(this.orderForm.get('productoId')?.value);
    const cantidad = Number(this.orderForm.get('cantidad')?.value);

    if (!productoId || !cantidad || cantidad < 1) {
      this.orderForm.get('productoId')?.markAsTouched();
      this.orderForm.get('cantidad')?.markAsTouched();
      this.showSnackBar('Seleccione un producto y una cantidad valida.', 'snackbar-error');
      return;
    }

    const product = this.products().find((currentProduct) => currentProduct.id === productoId);
    if (!product) {
      this.showSnackBar('El producto seleccionado no existe.', 'snackbar-error');
      return;
    }

    const existingItem = this.pendingItems().find((item) => item.productoId === productoId);
    const currentQuantity = existingItem?.cantidad ?? 0;
    const requestedQuantity = currentQuantity + cantidad;

    if (requestedQuantity > product.stock) {
      this.showSnackBar(`La cantidad solicitada supera el stock disponible de ${product.nombre}.`, 'snackbar-error');
      return;
    }

    this.pendingItems.update((items) => {
      if (existingItem) {
        return items.map((item) =>
          item.productoId === productoId
            ? { ...item, cantidad: item.cantidad + cantidad }
            : item
        );
      }

      return [...items, {
        productoId,
        productoNombre: product.nombre,
        categoriaId: product.categoriaId,
        cantidad,
        precioUnitario: product.precio,
        subtotal: product.precio * cantidad
      }];
    });

    this.orderForm.patchValue({
      productoId: null,
      cantidad: 1
    });
  }

  removePendingItem(productoId: number): void {
    this.pendingItems.update((items) => items.filter((item) => item.productoId !== productoId));
  }

  onSubmit(): void {
    if (this.pendingItems().length === 0) {
      this.showSnackBar('Agregue al menos un producto al pedido.', 'snackbar-error');
      return;
    }

    const currentUserId = this.authService.getUserId();
    if (!currentUserId) {
      this.showSnackBar('No se pudo identificar al usuario autenticado.', 'snackbar-error');
      return;
    }

    this.isSubmitting.set(true);
    const payload: CreateOrderRequest = {
      usuarioId: currentUserId,
      items: this.pendingItems().map((item) => ({
        productoId: item.productoId,
        cantidad: item.cantidad
      }))
    };

    this.orderService.createOrder(payload).subscribe({
      next: (createdOrder) => {
        this.isSubmitting.set(false);
        this.showForm.set(false);
        this.pendingItems.set([]);
        this.orders.update((currentOrders) => [createdOrder, ...currentOrders]);
        this.selectedOrder.set(createdOrder);
        this.showSnackBar('Pedido creado exitosamente.', 'snackbar-success');
      },
      error: (error) => {
        this.isSubmitting.set(false);
        const message = error?.error?.message || error?.error?.error || 'Error al registrar el pedido.';
        this.showSnackBar(message, 'snackbar-error');
      }
    });
  }

  changeOrderState(order: Order, newStatus: string): void {
    if (!order.id) return;

    this.orderService.updateOrderState(order.id, newStatus).subscribe({
      next: (updatedOrder) => {
        this.orders.update((ordersList) =>
          ordersList.map((currentOrder) => currentOrder.id === updatedOrder.id ? updatedOrder : currentOrder)
        );
        this.showSnackBar(`Estado del pedido #${order.id} cambiado a ${newStatus}.`, 'snackbar-success');
      },
      error: (error) => {
        const message = error?.error?.message || error?.error?.error || 'Error al actualizar el estado del pedido.';
        this.showSnackBar(message, 'snackbar-error');
      }
    });
  }

  protected formatOrderItems(order: Order): string {
    if (!order.items?.length) {
      return 'Sin items';
    }

    return order.items
      .map((item) => `${item.productoNombre ?? `Producto #${item.productoId}`} x${item.cantidad}`)
      .join(', ');
  }

  protected calculatePendingTotal(): number {
    return this.pendingItems().reduce((sum, item) => sum + this.calculateItemSubtotal(item), 0);
  }

  protected calculatePendingUnits(): number {
    return this.pendingItems().reduce((sum, item) => sum + item.cantidad, 0);
  }

  private showSnackBar(message: string, panelClass: string): void {
    this.snackBar.open(message, 'Cerrar', {
      duration: 3000,
      horizontalPosition: 'right',
      verticalPosition: 'top',
      panelClass: [panelClass]
    });
  }

  protected canManage(): boolean {
    return this.authService.getRole() === 'ADMIN';
  }
}
