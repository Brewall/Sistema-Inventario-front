import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface Product {
  id?: number;
  nombre: string;
  descripcion: string;
  precio: number;
  stock: number;
  categoriaId: number;
  createdAt?: string;
}

export interface ProductPageResponse {
  content: Product[];
  number: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first?: boolean;
  last?: boolean;
  numberOfElements?: number;
}

export interface StockActionResponse {
  mensaje: string;
}

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/api/productos`;

  getProducts(page = 0, size = 20): Observable<ProductPageResponse> {
    return this.http.get<ProductPageResponse>(`${this.apiUrl}?page=${page}&size=${size}`);
  }

  getProductById(id: number): Observable<Product> {
    return this.http.get<Product>(`${this.apiUrl}/${id}`);
  }

  createProduct(product: Product): Observable<Product> {
    return this.http.post<Product>(this.apiUrl, product);
  }

  updateProduct(id: number, product: Product): Observable<Product> {
    return this.http.put<Product>(`${this.apiUrl}/${id}`, product);
  }

  deleteProduct(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  incrementStock(id: number, cantidad = 1): Observable<StockActionResponse> {
    return this.http.post<StockActionResponse>(`${this.apiUrl}/${id}/stock/incrementar?cantidad=${cantidad}`, {});
  }

  decrementStock(id: number, cantidad = 1): Observable<StockActionResponse> {
    return this.http.post<StockActionResponse>(`${this.apiUrl}/${id}/stock/decrementar?cantidad=${cantidad}`, {});
  }
}
