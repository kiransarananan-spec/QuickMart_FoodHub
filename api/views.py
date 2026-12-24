from django.contrib.auth import authenticate, login, logout
from django.db import transaction
from django.views.decorators.csrf import csrf_exempt
from rest_framework import status, viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from .models import Category, Restaurant, Product, Order, OrderItem
from .serializers import (CategorySerializer, RestaurantSerializer, ProductSerializer,
                          OrderSerializer, RegisterSerializer)


class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer


class RestaurantViewSet(viewsets.ModelViewSet):
    queryset = Restaurant.objects.filter(is_active=True)
    serializer_class = RestaurantSerializer


class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.filter(is_active=True).select_related("category", "restaurant")
    serializer_class = ProductSerializer


@csrf_exempt
@api_view(["POST"])
@permission_classes([AllowAny])
def register(request):
    serializer = RegisterSerializer(data=request.data)
    if serializer.is_valid():
        user = serializer.save()
        login(request, user)
        return Response({"id": user.id, "username": user.username, "email": user.email,
                         "is_staff": user.is_staff}, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@csrf_exempt
@api_view(["POST"])
@permission_classes([AllowAny])
def login_view(request):
    user = authenticate(username=request.data.get("username"), password=request.data.get("password"))
    if user:
        login(request, user)
        return Response({"id": user.id, "username": user.username, "email": user.email,
                         "is_staff": user.is_staff})
    return Response({"detail": "Invalid username or password."}, status=status.HTTP_401_UNAUTHORIZED)


@csrf_exempt
@api_view(["POST"])
def logout_view(request):
    logout(request)
    return Response({"detail": "Logged out."})


@api_view(["GET"])
def me(request):
    if not request.user.is_authenticated:
        return Response({"authenticated": False})
    user = request.user
    return Response({"authenticated": True, "id": user.id, "username": user.username,
                     "email": user.email, "is_staff": user.is_staff})


@csrf_exempt
@api_view(["POST"])
@permission_classes([IsAuthenticated])
@transaction.atomic
def place_order(request):
    items = request.data.get("items", [])
    if not items:
        return Response({"detail": "Your cart is empty."}, status=status.HTTP_400_BAD_REQUEST)

    total = 0
    prepared = []
    for item in items:
        try:
            product = Product.objects.select_for_update().get(id=item["product"], is_active=True)
            quantity = int(item["quantity"])
        except (KeyError, Product.DoesNotExist, ValueError, TypeError):
            return Response({"detail": "Invalid cart item."}, status=status.HTTP_400_BAD_REQUEST)
        if quantity < 1 or quantity > product.stock:
            return Response({"detail": f"Not enough stock for {product.name}."}, status=400)
        prepared.append((product, quantity))
        total += product.price * quantity

    order = Order.objects.create(
        user=request.user,
        full_name=request.data["full_name"],
        phone=request.data["phone"],
        address=request.data["address"],
        total=total,
    )
    for product, quantity in prepared:
        OrderItem.objects.create(order=order, product=product, quantity=quantity, price=product.price)
        product.stock -= quantity
        product.save(update_fields=["stock"])
    return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def my_orders(request):
    return Response(OrderSerializer(request.user.orders.prefetch_related("items__product").all(), many=True).data)
