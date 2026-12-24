from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (CategoryViewSet, RestaurantViewSet, ProductViewSet, register,
                    login_view, logout_view, me, place_order, my_orders)

router = DefaultRouter()
router.register("categories", CategoryViewSet)
router.register("restaurants", RestaurantViewSet)
router.register("products", ProductViewSet)

urlpatterns = [
    path("", include(router.urls)),
    path("auth/register/", register),
    path("auth/login/", login_view),
    path("auth/logout/", logout_view),
    path("auth/me/", me),
    path("orders/place/", place_order),
    path("orders/", my_orders),
]
