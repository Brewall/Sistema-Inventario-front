import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface OrderItem {
  productoId: number;
  productoNombre?: string;
  categoriaId?: number;
  categoriaNombre?: string;
  cantidad: number;
  precioUnitario?: number;
  subtotal?: number;
}

export interface Order {
  id?: number;
  usuarioId: number;
  fecha: string;
  total: number;
  estado: string;
  items: OrderItem[];
}

export interface CreateOrderRequest {
  usuarioId: number;
  items: OrderItem[];
}

export interface PageResponse<T> {
  content: T[];
  number: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first?: boolean;
  last?: boolean;
  numberOfElements?: number;
}

export interface OrderFilters {
  estado?: string;
  from?: string;
  to?: string;
}

@Injectable({
  providedIn: 'root'
})
export class OrderService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/api/pedidos`;

  getOrders(page = 0, size = 20, filters?: OrderFilters): Observable<PageResponse<Order>> {
    const params = new URLSearchParams({
      page: String(page),
      size: String(size)
    });

    if (filters?.estado) {
      params.set('estado', filters.estado);
    }
    if (filters?.from) {
      params.set('from', filters.from);
    }
    if (filters?.to) {
      params.set('to', filters.to);
    }

    return this.http.get<PageResponse<Order>>(`${this.apiUrl}?${params.toString()}`);
  }

  getOrderById(id: number): Observable<Order> {
    return this.http.get<Order>(`${this.apiUrl}/${id}`);
  }

  getOrdersByUserId(usuarioId: number, page = 0, size = 20): Observable<PageResponse<Order>> {
    return this.http.get<PageResponse<Order>>(`${this.apiUrl}/mis-pedidos/${usuarioId}?page=${page}&size=${size}`);
  }

  createOrder(order: CreateOrderRequest): Observable<Order> {
    return this.http.post<Order>(this.apiUrl, order);
  }

  updateOrderState(id: number, estado: string): Observable<Order> {
    return this.http.patch<Order>(`${this.apiUrl}/${id}/estado?estado=${estado}`, {});
  }
}
