import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { Orders } from './orders';
import { AuthService } from '../../core/services/auth.service';
import { OrderService } from '../../core/services/order.service';
import { ProductService } from '../../core/services/product.service';

describe('Orders', () => {
  let component: Orders;
  let fixture: ComponentFixture<Orders>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let orderServiceSpy: jasmine.SpyObj<OrderService>;
  let productServiceSpy: jasmine.SpyObj<ProductService>;

  beforeEach(async () => {
    authServiceSpy = jasmine.createSpyObj<AuthService>('AuthService', ['getUserId', 'getRole']);
    orderServiceSpy = jasmine.createSpyObj<OrderService>('OrderService', ['getOrders', 'getOrdersByUserId', 'createOrder', 'updateOrderState']);
    productServiceSpy = jasmine.createSpyObj<ProductService>('ProductService', ['getProducts']);

    authServiceSpy.getUserId.and.returnValue(5);
    authServiceSpy.getRole.and.returnValue('USER');
    orderServiceSpy.getOrdersByUserId.and.returnValue(of({
      content: [],
      totalElements: 0,
      totalPages: 0,
      size: 20,
      number: 0
    }));
    orderServiceSpy.getOrders.and.returnValue(of({
      content: [],
      totalElements: 0,
      totalPages: 0,
      size: 20,
      number: 0
    }));
    productServiceSpy.getProducts.and.returnValue(of({
      content: [
        { id: 11, nombre: 'Mouse', descripcion: 'Desc', precio: 15, stock: 4, categoriaId: 1 }
      ],
      totalElements: 1,
      totalPages: 1,
      size: 20,
      number: 0
    }));

    await TestBed.configureTestingModule({
      imports: [Orders],
      providers: [
        { provide: AuthService, useValue: authServiceSpy },
        { provide: OrderService, useValue: orderServiceSpy },
        { provide: ProductService, useValue: productServiceSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(Orders);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('debe crear el componente', () => {
    expect(component).toBeTruthy();
  });

  it('carga pedidos del usuario autenticado cuando el rol es USER', () => {
    expect(orderServiceSpy.getOrdersByUserId).toHaveBeenCalledWith(5);
    expect(orderServiceSpy.getOrders).not.toHaveBeenCalled();
  });

  it('carga todos los pedidos cuando el rol es ADMIN', () => {
    authServiceSpy.getRole.and.returnValue('ADMIN');

    component.loadOrders();

    expect(orderServiceSpy.getOrders).toHaveBeenCalled();
  });

  it('envia usuarioId e items al crear un pedido', () => {
    orderServiceSpy.createOrder.and.returnValue(of({
      id: 99,
      usuarioId: 5,
      fecha: '2026-06-20T10:00:00',
      total: 15,
      estado: 'PENDIENTE',
      items: [{ productoId: 11, productoNombre: 'Mouse', cantidad: 2, precioUnitario: 7.5, subtotal: 15 }]
    }));

    component.openCreateForm();
    component.orderForm.get('productoId')?.setValue(11);
    component.orderForm.get('cantidad')?.setValue(2);
    component.addItemToOrder();
    component.onSubmit();

    expect(orderServiceSpy.createOrder).toHaveBeenCalledWith({
      usuarioId: 5,
      items: [{ productoId: 11, cantidad: 2 }]
    });
  });

  it('muestra error cuando no puede identificar al usuario', () => {
    authServiceSpy.getUserId.and.returnValue(null);

    component.openCreateForm();

    expect(component.showForm()).toBeFalse();
  });
});
