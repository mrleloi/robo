FROM registry.access.redhat.com/ubi8/nginx-124:1-1766406056

USER 0

WORKDIR /opt/app-root/src

COPY dist ./
COPY nginx.conf /etc/nginx/nginx.conf

RUN chown -R 1001:0 /opt/app-root/src && chmod -R g+rwX /opt/app-root/src

USER 1001

EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]
